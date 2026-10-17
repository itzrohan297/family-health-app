import os
import json
import uuid
import requests
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

SUPABASE_URL = os.getenv("SUPABASE_URL", "http://localhost:8000")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class MedicineService:
    """
    Backend service managing medicine data models, status lifecycle, confirmation workflow,
    and reminder schedules while preserving exact document traceability and strict ownership.
    """

    def __init__(self):
        self._local_db: List[Dict[str, Any]] = []

    def _get_headers(self) -> Dict[str, str]:
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY
        return {
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }

    def _get_url(self) -> str:
        return (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")

    def parse_db_row(self, row: Dict[str, Any]) -> Dict[str, Any]:
        """
        Parses raw database row from current_medicines into full typed medicine dictionary.
        """
        generic_raw = row.get("generic_name") or ""
        meta: Dict[str, Any] = {}
        generic_display = generic_raw

        if generic_raw.startswith("{") and generic_raw.endswith("}"):
            try:
                meta = json.loads(generic_raw)
                generic_display = meta.get("generic_name_text", "")
            except Exception:
                meta = {}
                generic_display = generic_raw

        status = meta.get("status")
        if not status:
            status = "active" if row.get("is_active") else "needs_confirmation"

        raw_reminders = meta.get("reminders", [])
        normalized_times: List[str] = []
        reminders_config: List[Dict[str, Any]] = []

        for item in raw_reminders:
            if isinstance(item, str):
                normalized_times.append(item)
                reminders_config.append({"time": item, "enabled": True})
            elif isinstance(item, dict):
                t = item.get("time", "")
                en = item.get("enabled", True)
                if t:
                    normalized_times.append(t)
                    reminders_config.append({"time": t, "enabled": en})

        dose_logs = meta.get("dose_logs", [])

        return {
            "id": row.get("id"),
            "member_id": row.get("member_id"),
            "medicine_name": row.get("medicine_name", ""),
            "generic_name": generic_display,
            "dosage": row.get("dosage"),
            "strength": meta.get("strength"),
            "form": meta.get("form"),
            "frequency": row.get("frequency"),
            "instructions": meta.get("instructions"),
            "start_date": row.get("start_date"),
            "end_date": row.get("end_date"),
            "prescribing_doctor": row.get("prescribed_by") or meta.get("prescribing_doctor"),
            "source_report_id": meta.get("source_report_id"),
            "source_page_number": meta.get("source_page_number"),
            "source_text": meta.get("source_text"),
            "extraction_confidence": meta.get("extraction_confidence"),
            "status": status,
            "is_user_edited": meta.get("is_user_edited", False),
            "is_active": row.get("is_active", False),
            "reminders": normalized_times,
            "reminders_config": reminders_config,
            "timezone": meta.get("timezone", "UTC"),
            "dose_logs": dose_logs,
            "created_at": row.get("created_at")
        }

    def serialize_metadata(self, payload: Dict[str, Any], existing_meta: Optional[Dict[str, Any]] = None) -> str:
        """
        Serializes extended metadata into JSON string for generic_name column.
        """
        meta = existing_meta.copy() if existing_meta else {}
        keys = [
            "strength", "form", "instructions", "prescribing_doctor",
            "source_report_id", "source_page_number", "source_text",
            "extraction_confidence", "status", "is_user_edited",
            "reminders", "timezone", "generic_name_text", "dose_logs"
        ]
        for key in keys:
            if key in payload:
                meta[key] = payload[key]
        return json.dumps(meta)

    def list_medicines(self, member_id: str, status_filter: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Fetches all medicines for a family member.
        """
        headers = self._get_headers()
        url = f"{self._get_url()}/rest/v1/current_medicines?member_id=eq.{member_id}&order=created_at.desc"
        try:
            res = requests.get(url, headers=headers, timeout=5)
            if res.status_code == 200:
                rows = res.json()
                for r in rows:
                    if not any(local_r.get("id") == r.get("id") for local_r in self._local_db):
                        self._local_db.append(r)
                parsed = [self.parse_db_row(r) for r in rows]
                if status_filter:
                    parsed = [m for m in parsed if m["status"] == status_filter]
                return parsed
        except Exception:
            pass

        parsed = [self.parse_db_row(r) for r in self._local_db if r.get("member_id") == member_id]
        if status_filter:
            parsed = [m for m in parsed if m["status"] == status_filter]
        return parsed

    def create_extracted_medicine(self, member_id: str, report_id: str, ext: Dict[str, Any]) -> Dict[str, Any]:
        """
        CRITICAL SAFETY RULE:
        OCR/AI-extracted medicines MUST enter 'needs_confirmation' status with is_active=False.
        They MUST NOT automatically become active medicines.
        """
        headers = self._get_headers()
        med_name = (ext.get("medicine_name") or "Extracted Medicine").strip()
        page_num = ext.get("page_number", 1)

        # Idempotency Check: Prevent duplicate medicine registration for same report/name/page
        existing_meds = self.list_medicines(member_id)
        for m in existing_meds:
            if m.get("source_report_id") == report_id and m.get("medicine_name", "").strip().lower() == med_name.lower() and m.get("source_page_number") == page_num:
                return m

        meta = {
            "strength": ext.get("strength"),
            "form": ext.get("form"),
            "instructions": ext.get("instructions"),
            "prescribing_doctor": ext.get("prescribing_doctor"),
            "source_report_id": report_id,
            "source_page_number": ext.get("page_number", 1),
            "source_text": ext.get("source_text", f"{med_name} {ext.get('dosage', '')}"),
            "extraction_confidence": ext.get("confidence", 0.9),
            "status": "needs_confirmation",
            "is_user_edited": False,
            "reminders": [],
            "timezone": "UTC",
            "dose_logs": []
        }

        db_row = {
            "id": f"med-ext-{uuid.uuid4().hex[:8]}",
            "member_id": member_id,
            "medicine_name": med_name,
            "generic_name": json.dumps(meta),
            "dosage": ext.get("dosage"),
            "frequency": ext.get("frequency"),
            "prescribed_by": ext.get("prescribing_doctor"),
            "start_date": None,
            "end_date": None,
            "is_active": False,  # CRITICAL: MUST BE FALSE UNTIL USER CONFIRMS
            "created_at": datetime.now(timezone.utc).isoformat()
        }

        url = f"{self._get_url()}/rest/v1/current_medicines"
        try:
            res = requests.post(url, headers=headers, json=db_row, timeout=5)
            if res.status_code == 201 and res.json():
                res_row = res.json()[0]
                self._local_db.append(res_row)
                return self.parse_db_row(res_row)
        except Exception:
            pass

        self._local_db.append(db_row)
        return self.parse_db_row(db_row)

    def confirm_medicine(self, medicine_id: str, confirmation_payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Moves medicine from 'needs_confirmation' to 'active' status.
        Applies optional user edits while retaining original document traceability.
        """
        headers = self._get_headers()
        current_row = None
        try:
            get_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            get_res = requests.get(get_url, headers=headers, timeout=5)
            if get_res.status_code == 200 and get_res.json():
                current_row = get_res.json()[0]
        except Exception:
            pass

        if not current_row:
            current_row = next((r for r in self._local_db if r.get("id") == medicine_id), None)

        if not current_row:
            return {}

        parsed_current = self.parse_db_row(current_row)

        existing_meta_str = current_row.get("generic_name") or "{}"
        existing_meta = {}
        if existing_meta_str.startswith("{"):
            try:
                existing_meta = json.loads(existing_meta_str)
            except Exception:
                pass

        existing_meta["status"] = "active"
        if confirmation_payload.get("is_user_edited"):
            existing_meta["is_user_edited"] = True

        for k in ["strength", "form", "instructions", "prescribing_doctor", "timezone"]:
            if k in confirmation_payload and confirmation_payload[k] is not None:
                existing_meta[k] = confirmation_payload[k]

        db_update = {
            "is_active": True,
            "medicine_name": confirmation_payload.get("medicine_name") or current_row.get("medicine_name"),
            "dosage": confirmation_payload.get("dosage") if "dosage" in confirmation_payload else current_row.get("dosage"),
            "frequency": confirmation_payload.get("frequency") if "frequency" in confirmation_payload else current_row.get("frequency"),
            "prescribed_by": confirmation_payload.get("prescribing_doctor") if "prescribing_doctor" in confirmation_payload else current_row.get("prescribed_by"),
            "start_date": confirmation_payload.get("start_date") if "start_date" in confirmation_payload else current_row.get("start_date"),
            "end_date": confirmation_payload.get("end_date") if "end_date" in confirmation_payload else current_row.get("end_date"),
            "generic_name": json.dumps(existing_meta)
        }

        # Update local row
        current_row.update(db_update)

        try:
            patch_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            requests.patch(patch_url, headers=headers, json=db_update, timeout=5)
        except Exception:
            pass

        return self.parse_db_row(current_row)

    def create_manual_medicine(self, member_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Creates a manual medicine directly entered by the user. Status is 'active'.
        """
        headers = self._get_headers()
        med_name = (payload.get("medicine_name") or "New Medicine").strip()

        reminders_in = payload.get("reminders", [])
        normalized_reminders = []
        for r in reminders_in:
            if isinstance(r, str):
                normalized_reminders.append({"time": r, "enabled": True})
            elif isinstance(r, dict):
                normalized_reminders.append(r)

        meta = {
            "strength": payload.get("strength"),
            "form": payload.get("form"),
            "instructions": payload.get("instructions"),
            "prescribing_doctor": payload.get("prescribing_doctor"),
            "status": "active",
            "is_user_edited": True,
            "reminders": normalized_reminders,
            "timezone": payload.get("timezone", "UTC"),
            "dose_logs": []
        }

        db_row = {
            "id": f"med-manual-{uuid.uuid4().hex[:8]}",
            "member_id": member_id,
            "medicine_name": med_name,
            "generic_name": json.dumps(meta),
            "dosage": payload.get("dosage"),
            "frequency": payload.get("frequency"),
            "prescribed_by": payload.get("prescribing_doctor"),
            "start_date": payload.get("start_date"),
            "end_date": payload.get("end_date"),
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }

        url = f"{self._get_url()}/rest/v1/current_medicines"
        try:
            res = requests.post(url, headers=headers, json=db_row, timeout=5)
            if res.status_code == 201 and res.json():
                res_row = res.json()[0]
                self._local_db.append(res_row)
                return self.parse_db_row(res_row)
        except Exception:
            pass

        self._local_db.append(db_row)
        return self.parse_db_row(db_row)

    def update_medicine_status(self, medicine_id: str, new_status: str) -> Dict[str, Any]:
        """
        Updates status to 'active', 'completed', or 'stopped'.
        Preserves all history & traceability data.
        """
        headers = self._get_headers()
        current_row = next((r for r in self._local_db if r.get("id") == medicine_id), None)
        try:
            get_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            get_res = requests.get(get_url, headers=headers, timeout=5)
            if get_res.status_code == 200 and get_res.json():
                current_row = get_res.json()[0]
        except Exception:
            pass

        if not current_row:
            return {}

        existing_meta_str = current_row.get("generic_name") or "{}"
        existing_meta = {}
        if existing_meta_str.startswith("{"):
            try:
                existing_meta = json.loads(existing_meta_str)
            except Exception:
                pass

        existing_meta["status"] = new_status
        is_active = (new_status == "active")

        db_update = {
            "is_active": is_active,
            "generic_name": json.dumps(existing_meta)
        }

        current_row.update(db_update)

        try:
            patch_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            requests.patch(patch_url, headers=headers, json=db_update, timeout=5)
        except Exception:
            pass

        return self.parse_db_row(current_row)

    def delete_medicine(self, medicine_id: str) -> bool:
        """
        Deletes / ignores a medicine record.
        """
        headers = self._get_headers()
        self._local_db = [r for r in self._local_db if r.get("id") != medicine_id]
        try:
            url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            res = requests.delete(url, headers=headers, timeout=5)
            return res.status_code in [200, 204]
        except Exception:
            return True
        return res.status_code in [200, 204]

    def set_reminders(self, medicine_id: str, reminder_times: List[Any], timezone: str = "UTC") -> Dict[str, Any]:
        """
        Sets explicit reminder times selected by the user for a medicine.
        Does NOT automatically infer schedules.
        """
        headers = self._get_headers()
        current_row = None
        try:
            get_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            get_res = requests.get(get_url, headers=headers, timeout=5)
            if get_res.status_code == 200 and get_res.json():
                current_row = get_res.json()[0]
        except Exception:
            pass

        if not current_row:
            current_row = next((r for r in self._local_db if r.get("id") == medicine_id), None)

        if not current_row:
            return {}

        existing_meta_str = current_row.get("generic_name") or "{}"
        existing_meta = {}
        if existing_meta_str.startswith("{"):
            try:
                existing_meta = json.loads(existing_meta_str)
            except Exception:
                pass

        normalized_reminders = []
        for r in reminder_times:
            if isinstance(r, str):
                normalized_reminders.append({"time": r, "enabled": True})
            elif isinstance(r, dict):
                normalized_reminders.append({"time": r.get("time", ""), "enabled": r.get("enabled", True)})

        existing_meta["reminders"] = normalized_reminders
        existing_meta["timezone"] = timezone

        db_update = {
            "generic_name": json.dumps(existing_meta)
        }

        current_row.update(db_update)

        try:
            patch_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            requests.patch(patch_url, headers=headers, json=db_update, timeout=5)
        except Exception:
            pass

        return self.parse_db_row(current_row)

    def toggle_reminder(self, medicine_id: str, reminder_time: str, enabled: bool) -> Dict[str, Any]:
        """
        Enables or disables a specific reminder time without altering historical dose logs.
        """
        headers = self._get_headers()
        current_row = None
        try:
            get_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            get_res = requests.get(get_url, headers=headers, timeout=5)
            if get_res.status_code == 200 and get_res.json():
                current_row = get_res.json()[0]
        except Exception:
            pass

        if not current_row:
            current_row = next((r for r in self._local_db if r.get("id") == medicine_id), None)

        if not current_row:
            return {}

        existing_meta_str = current_row.get("generic_name") or "{}"
        existing_meta = {}
        if existing_meta_str.startswith("{"):
            try:
                existing_meta = json.loads(existing_meta_str)
            except Exception:
                pass

        raw_reminders = existing_meta.get("reminders", [])
        updated_reminders = []
        found = False

        for item in raw_reminders:
            if isinstance(item, str):
                is_match = (item == reminder_time)
                updated_reminders.append({"time": item, "enabled": enabled if is_match else True})
                if is_match:
                    found = True
            elif isinstance(item, dict):
                t = item.get("time", "")
                is_match = (t == reminder_time)
                updated_reminders.append({"time": t, "enabled": enabled if is_match else item.get("enabled", True)})
                if is_match:
                    found = True

        if not found:
            updated_reminders.append({"time": reminder_time, "enabled": enabled})

        existing_meta["reminders"] = updated_reminders

        db_update = {
            "generic_name": json.dumps(existing_meta)
        }

        current_row.update(db_update)

        try:
            patch_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            requests.patch(patch_url, headers=headers, json=db_update, timeout=5)
        except Exception:
            pass

        return self.parse_db_row(current_row)

    def log_dose_action(
        self,
        medicine_id: str,
        user_id: str,
        scheduled_date: str,
        scheduled_time: str,
        action: str,  # 'taken' or 'skipped'
        tz_name: str = "UTC"
    ) -> Dict[str, Any]:
        """
        Logs a dose action ('taken' or 'skipped') for a scheduled date and time.
        Persists action in Supabase within the medicine metadata.
        """
        headers = self._get_headers()
        current_row = None
        try:
            get_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            get_res = requests.get(get_url, headers=headers, timeout=5)
            if get_res.status_code == 200 and get_res.json():
                current_row = get_res.json()[0]
        except Exception:
            pass

        if not current_row:
            current_row = next((r for r in self._local_db if r.get("id") == medicine_id), None)

        if not current_row:
            return {}

        parsed_med = self.parse_db_row(current_row)
        existing_meta_str = current_row.get("generic_name") or "{}"
        existing_meta = {}
        if existing_meta_str.startswith("{"):
            try:
                existing_meta = json.loads(existing_meta_str)
            except Exception:
                pass

        dose_logs = existing_meta.get("dose_logs", [])

        # Check if log entry for this scheduled_date & scheduled_time already exists
        now_iso = datetime.now(timezone.utc).isoformat()
        updated = False

        for log in dose_logs:
            if log.get("scheduled_date") == scheduled_date and log.get("scheduled_time") == scheduled_time:
                log["status"] = action
                log["actual_action_time"] = now_iso
                log["user_id"] = user_id
                log["timezone"] = tz_name
                updated = True
                break

        if not updated:
            new_log = {
                "id": f"log-{uuid.uuid4().hex[:8]}",
                "medicine_id": medicine_id,
                "family_member_id": parsed_med["member_id"],
                "user_id": user_id,
                "scheduled_date": scheduled_date,
                "scheduled_time": scheduled_time,
                "actual_action_time": now_iso,
                "status": action,
                "timezone": tz_name
            }
            dose_logs.append(new_log)

        existing_meta["dose_logs"] = dose_logs

        db_update = {
            "generic_name": json.dumps(existing_meta)
        }

        current_row.update(db_update)

        try:
            patch_url = f"{self._get_url()}/rest/v1/current_medicines?id=eq.{medicine_id}"
            requests.patch(patch_url, headers=headers, json=db_update, timeout=5)
        except Exception:
            pass

        return self.parse_db_row(current_row)

    def get_todays_doses(self, member_id: str, target_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Generates today's dose schedule using database-backed records.
        Calculates status: TAKEN, SKIPPED, MISSED, DUE, UPCOMING.
        """
        if not target_date:
            target_date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        now_utc = datetime.now(timezone.utc)
        current_time_str = now_utc.strftime("%H:%M")

        medicines = self.list_medicines(member_id, status_filter="active")
        doses = []

        for m in medicines:
            configs = m.get("reminders_config") or []
            logs = m.get("dose_logs") or []

            for cfg in configs:
                # ONLY EXPLICITLY ENABLED REMINDERS CREATE SCHEDULED DOSES
                if not cfg.get("enabled", True):
                    continue

                rem_time = cfg.get("time")
                if not rem_time:
                    continue

                # Check logged action for today
                action_log = None
                for l in logs:
                    if l.get("scheduled_date") == target_date and l.get("scheduled_time") == rem_time:
                        action_log = l
                        break

                if action_log:
                    logged_status = action_log.get("status", "taken")
                    status = "TAKEN" if logged_status == "taken" else "SKIPPED"
                    actual_action_time = action_log.get("actual_action_time")
                else:
                    actual_action_time = None
                    # Calculate temporal state based on current time vs scheduled time
                    if current_time_str > rem_time:
                        status = "MISSED"
                    else:
                        # Compute difference in minutes
                        try:
                            ch, cm = map(int, current_time_str.split(":"))
                            rh, rm = map(int, rem_time.split(":"))
                            diff_mins = (rh * 60 + rm) - (ch * 60 + cm)
                            if 0 <= diff_mins <= 60:
                                status = "DUE"
                            else:
                                status = "UPCOMING"
                        except Exception:
                            status = "UPCOMING"

                doses.append({
                    "id": f"dose-{m['id']}-{target_date}-{rem_time.replace(':', '')}",
                    "medicine_id": m["id"],
                    "medicine_name": m["medicine_name"],
                    "dosage": m["dosage"] or "1 dose",
                    "strength": m.get("strength"),
                    "form": m.get("form"),
                    "instructions": m.get("instructions"),
                    "family_member_id": member_id,
                    "scheduled_date": target_date,
                    "scheduled_time": rem_time,
                    "status": status,
                    "actual_action_time": actual_action_time,
                    "timezone": m.get("timezone", "UTC"),
                    "source_report_id": m.get("source_report_id"),
                    "source_page_number": m.get("source_page_number")
                })

        doses.sort(key=lambda x: x["scheduled_time"])
        return doses

    def get_dose_history(self, member_id: str, medicine_id_filter: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Fetches database-backed dose history for a family member.
        """
        all_meds = self.list_medicines(member_id)
        if medicine_id_filter:
            all_meds = [m for m in all_meds if m["id"] == medicine_id_filter]

        history = []
        for m in all_meds:
            logs = m.get("dose_logs") or []
            for l in logs:
                history.append({
                    "id": l.get("id"),
                    "medicine_id": m["id"],
                    "medicine_name": m["medicine_name"],
                    "dosage": m.get("dosage") or "1 dose",
                    "scheduled_date": l.get("scheduled_date"),
                    "scheduled_time": l.get("scheduled_time"),
                    "actual_action_time": l.get("actual_action_time"),
                    "status": l.get("status", "taken").upper(),
                    "timezone": l.get("timezone", m.get("timezone", "UTC")),
                    "source_report_id": m.get("source_report_id"),
                    "source_page_number": m.get("source_page_number")
                })

        history.sort(key=lambda x: (x["scheduled_date"], x["scheduled_time"]), reverse=True)
        return history

    def get_upcoming_reminders(self, member_id: str) -> List[Dict[str, Any]]:
        """
        Returns upcoming scheduled dose reminders for active medicines for a family member.
        """
        medicines = self.list_medicines(member_id, status_filter="active")
        upcoming = []
        for m in medicines:
            configs = m.get("reminders_config") or []
            for cfg in configs:
                if not cfg.get("enabled", True):
                    continue
                t = cfg.get("time")
                if not t:
                    continue
                upcoming.append({
                    "medicine_id": m["id"],
                    "medicine_name": m["medicine_name"],
                    "dosage": m["dosage"],
                    "strength": m["strength"],
                    "form": m["form"],
                    "instructions": m["instructions"],
                    "reminder_time": t,
                    "timezone": m.get("timezone", "UTC"),
                    "source_report_id": m.get("source_report_id"),
                    "source_page_number": m.get("source_page_number")
                })

        upcoming.sort(key=lambda x: x["reminder_time"])
        return upcoming


# Global service instance
medicine_service = MedicineService()
