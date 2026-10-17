import os
import json
import uuid
import re
import sqlite3
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Request, Response, Header
from fastapi.responses import JSONResponse

from database import get_connection
from routers.auth import decode_jwt, JWT_SECRET, USER_SESSIONS

router = APIRouter(prefix="/rest/v1", tags=["PostgREST"])

ALLOWED_TABLES = {
    "users",
    "family_members",
    "health_reports",
    "current_medicines",
    "medicine_reminders",
    "medical_document_pages",
    "medical_extracted_data",
    "medical_ai_explanations",
    "health_metrics",
    "drug_interaction_checks",
    "timeline_events",
}

def get_auth_context(authorization: Optional[str] = None, apikey: Optional[str] = None) -> tuple[Optional[str], bool]:
    """
    Returns (user_id, is_service_role).
    """
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", JWT_SECRET)
    if (authorization and service_role_key in authorization) or (apikey and apikey == service_role_key):
        return None, True

    token = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
    elif apikey and apikey != os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"):
        token = apikey

    if token:
        payload = decode_jwt(token)
        if payload and "sub" in payload:
            return payload["sub"], False
        if token in USER_SESSIONS:
            return USER_SESSIONS[token].get("id"), False

    return None, False

def parse_postgrest_filters(query_params: dict, table_name: str) -> tuple[List[str], List[Any], Optional[str], Optional[int], Optional[int], List[str]]:
    where_clauses: List[str] = []
    params: List[Any] = []
    order_by: Optional[str] = None
    limit: Optional[int] = None
    offset: Optional[int] = None
    select_cols: List[str] = ["*"]

    for key, val in query_params.items():
        if key == "select":
            if val and val != "*":
                cols = [c.strip() for c in val.split(",") if re.match(r"^[a-zA-Z0-9_]+$", c.strip())]
                if cols:
                    select_cols = cols
            continue
        elif key == "order":
            parts = val.split(".")
            col = parts[0]
            direction = "DESC" if len(parts) > 1 and "desc" in parts[1].lower() else "ASC"
            if re.match(r"^[a-zA-Z0-9_]+$", col):
                order_by = f"{col} {direction}"
            continue
        elif key == "limit":
            try:
                limit = int(val)
            except ValueError:
                pass
            continue
        elif key == "offset":
            try:
                offset = int(val)
            except ValueError:
                pass
            continue
        elif key in ["on_conflict", "columns"]:
            continue

        if not re.match(r"^[a-zA-Z0-9_]+$", key):
            continue

        if val.startswith("eq."):
            where_clauses.append(f"{key} = ?")
            params.append(val[3:])
        elif val.startswith("neq."):
            where_clauses.append(f"{key} != ?")
            params.append(val[4:])
        elif val.startswith("in.(") and val.endswith(")"):
            inner = val[4:-1]
            raw_items = [i.strip() for i in inner.split(",") if i.strip()]
            if raw_items:
                placeholders = ",".join(["?"] * len(raw_items))
                where_clauses.append(f"{key} IN ({placeholders})")
                params.extend(raw_items)
            else:
                where_clauses.append("1 = 0")
        elif val == "is.null":
            where_clauses.append(f"{key} IS NULL")
        elif val == "not.is.null":
            where_clauses.append(f"{key} IS NOT NULL")

    return where_clauses, params, order_by, limit, offset, select_cols

def apply_rls(table_name: str, user_id: str, is_service_role: bool, where_clauses: List[str], params: List[Any]):
    if is_service_role:
        return

    if not user_id:
        where_clauses.append("1 = 0")
        return

    if table_name == "family_members":
        where_clauses.append("user_id = ?")
        params.append(user_id)
    elif table_name == "users":
        where_clauses.append("id = ?")
        params.append(user_id)
    elif table_name in ["medicine_reminders", "timeline_events"]:
        where_clauses.append("user_id = ?")
        params.append(user_id)
    elif table_name in ["health_reports", "current_medicines", "health_metrics"]:
        where_clauses.append("member_id IN (SELECT id FROM family_members WHERE user_id = ?)")
        params.append(user_id)
    elif table_name in ["medical_document_pages", "medical_extracted_data", "medical_ai_explanations"]:
        where_clauses.append("report_id IN (SELECT hr.id FROM health_reports hr JOIN family_members fm ON hr.member_id = fm.id WHERE fm.user_id = ?)")
        params.append(user_id)

def format_row(row: sqlite3.Row) -> dict:
    d = dict(row)
    for k, v in d.items():
        if isinstance(v, str) and (v.startswith("{") or v.startswith("[")):
            try:
                d[k] = json.loads(v)
            except Exception:
                pass
    return d

@router.get("/{table_name}")
async def get_table_rows(
    table_name: str,
    request: Request,
    authorization: Optional[str] = Header(None),
    apikey: Optional[str] = Header(None),
    accept: Optional[str] = Header(None)
):
    if table_name not in ALLOWED_TABLES:
        return JSONResponse(status_code=404, content={"message": f"Table {table_name} not found"})

    user_id, is_service_role = get_auth_context(authorization, apikey)
    where_clauses, params, order_by, limit, offset, select_cols = parse_postgrest_filters(dict(request.query_params), table_name)
    apply_rls(table_name, user_id, is_service_role, where_clauses, params)

    where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
    order_sql = f" ORDER BY {order_by}" if order_by else ""
    limit_sql = f" LIMIT {limit}" if limit is not None else ""
    offset_sql = f" OFFSET {offset}" if offset is not None else ""
    cols_sql = ", ".join(select_cols)

    sql = f"SELECT {cols_sql} FROM {table_name}{where_sql}{order_sql}{limit_sql}{offset_sql}"

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        results = [format_row(r) for r in rows]

        # Handle PostgREST .single() / .maybeSingle() header
        if accept and "vnd.pgrst.object" in accept:
            if not results:
                return Response(status_code=406 if "exact" in (request.headers.get("Prefer", "")) else 200, content=json.dumps(None), media_type="application/json")
            return JSONResponse(status_code=200, content=results[0])

        return JSONResponse(status_code=200, content=results)
    finally:
        conn.close()

@router.post("/{table_name}")
async def insert_table_rows(
    table_name: str,
    request: Request,
    authorization: Optional[str] = Header(None),
    apikey: Optional[str] = Header(None),
    prefer: Optional[str] = Header(None),
    accept: Optional[str] = Header(None)
):
    if table_name not in ALLOWED_TABLES:
        return JSONResponse(status_code=404, content={"message": f"Table {table_name} not found"})

    user_id, is_service_role = get_auth_context(authorization, apikey)
    if not is_service_role and not user_id:
        return JSONResponse(status_code=401, content={"message": "Authentication required"})

    try:
        body = await request.json()
    except Exception:
        body = {}

    rows_to_insert = body if isinstance(body, list) else [body]
    if not rows_to_insert or not isinstance(rows_to_insert[0], dict):
        return JSONResponse(status_code=400, content={"message": "Invalid payload"})

    conn = get_connection()
    cursor = conn.cursor()
    inserted_rows: List[dict] = []

    is_upsert = "merge-duplicates" in (prefer or "") or "on_conflict" in request.query_params

    try:
        for item in rows_to_insert:
            data = item.copy()
            if "id" not in data or not data["id"]:
                data["id"] = str(uuid.uuid4())

            # Set user_id automatically if missing and applicable
            if table_name in ["family_members", "medicine_reminders", "timeline_events"] and user_id and not is_service_role:
                data["user_id"] = user_id
            elif table_name == "users" and user_id and not is_service_role and "id" not in data:
                data["id"] = user_id

            # RLS verification for inserting child entities
            if not is_service_role and user_id:
                if table_name in ["health_reports", "current_medicines", "health_metrics"]:
                    m_id = data.get("member_id")
                    cursor.execute("SELECT id FROM family_members WHERE id = ? AND user_id = ?", (m_id, user_id))
                    if not cursor.fetchone():
                        return JSONResponse(status_code=403, content={"message": "Forbidden: family member not owned"})

            # Convert dict/list fields to JSON strings
            for k, v in data.items():
                if isinstance(v, (dict, list)):
                    data[k] = json.dumps(v)

            cols = list(data.keys())
            placeholders = ["?"] * len(cols)
            vals = [data[c] for c in cols]

            if is_upsert:
                update_set = ", ".join([f"{c} = excluded.{c}" for c in cols if c != "id"])
                sql = f"INSERT INTO {table_name} ({', '.join(cols)}) VALUES ({', '.join(placeholders)}) ON CONFLICT(id) DO UPDATE SET {update_set} RETURNING *"
            else:
                sql = f"INSERT INTO {table_name} ({', '.join(cols)}) VALUES ({', '.join(placeholders)}) RETURNING *"

            cursor.execute(sql, vals)
            new_row = cursor.fetchone()
            if new_row:
                inserted_rows.append(format_row(new_row))

        conn.commit()

        if accept and "vnd.pgrst.object" in accept:
            return JSONResponse(status_code=201, content=inserted_rows[0] if inserted_rows else {})
        return JSONResponse(status_code=201, content=inserted_rows if isinstance(body, list) else (inserted_rows[0] if inserted_rows else {}))
    except Exception as e:
        conn.rollback()
        return JSONResponse(status_code=400, content={"message": str(e), "code": "PGRST_ERROR"})
    finally:
        conn.close()

@router.patch("/{table_name}")
async def update_table_rows(
    table_name: str,
    request: Request,
    authorization: Optional[str] = Header(None),
    apikey: Optional[str] = Header(None),
    prefer: Optional[str] = Header(None),
    accept: Optional[str] = Header(None)
):
    if table_name not in ALLOWED_TABLES:
        return JSONResponse(status_code=404, content={"message": f"Table {table_name} not found"})

    user_id, is_service_role = get_auth_context(authorization, apikey)
    if not is_service_role and not user_id:
        return JSONResponse(status_code=401, content={"message": "Authentication required"})

    try:
        data = await request.json()
    except Exception:
        data = {}

    where_clauses, params, _, _, _, _ = parse_postgrest_filters(dict(request.query_params), table_name)
    apply_rls(table_name, user_id, is_service_role, where_clauses, params)

    if not where_clauses:
        return JSONResponse(status_code=400, content={"message": "Update requires a filter"})

    set_clauses: List[str] = []
    set_params: List[Any] = []
    for k, v in data.items():
        if re.match(r"^[a-zA-Z0-9_]+$", k) and k != "id":
            val = json.dumps(v) if isinstance(v, (dict, list)) else v
            set_clauses.append(f"{k} = ?")
            set_params.append(val)

    if not set_clauses:
        return JSONResponse(status_code=400, content={"message": "No valid fields to update"})

    sql = f"UPDATE {table_name} SET {', '.join(set_clauses)} WHERE {' AND '.join(where_clauses)} RETURNING *"
    all_params = set_params + params

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, all_params)
        updated_rows = [format_row(r) for r in cursor.fetchall()]
        conn.commit()

        if accept and "vnd.pgrst.object" in accept:
            return JSONResponse(status_code=200, content=updated_rows[0] if updated_rows else {})
        return JSONResponse(status_code=200, content=updated_rows)
    except Exception as e:
        conn.rollback()
        return JSONResponse(status_code=400, content={"message": str(e), "code": "PGRST_ERROR"})
    finally:
        conn.close()

@router.delete("/{table_name}")
async def delete_table_rows(
    table_name: str,
    request: Request,
    authorization: Optional[str] = Header(None),
    apikey: Optional[str] = Header(None)
):
    if table_name not in ALLOWED_TABLES:
        return JSONResponse(status_code=404, content={"message": f"Table {table_name} not found"})

    user_id, is_service_role = get_auth_context(authorization, apikey)
    if not is_service_role and not user_id:
        return JSONResponse(status_code=401, content={"message": "Authentication required"})

    where_clauses, params, _, _, _, _ = parse_postgrest_filters(dict(request.query_params), table_name)
    apply_rls(table_name, user_id, is_service_role, where_clauses, params)

    if not where_clauses:
        return JSONResponse(status_code=400, content={"message": "Delete requires a filter"})

    sql = f"DELETE FROM {table_name} WHERE {' AND '.join(where_clauses)}"

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        conn.commit()
        return Response(status_code=204)
    except Exception as e:
        conn.rollback()
        return JSONResponse(status_code=400, content={"message": str(e), "code": "PGRST_ERROR"})
    finally:
        conn.close()
