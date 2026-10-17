import os
import requests
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Header, Query
from pydantic import BaseModel

from services.drug_service import drug_service
from routers.medicines import get_current_user, verify_family_member_ownership

router = APIRouter(prefix="/api/medicines/interactions", tags=["drug-interactions"])


class CheckInteractionsRequest(BaseModel):
    member_id: str


@router.post("/check")
async def trigger_interaction_check(
    payload: CheckInteractionsRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Triggers safety interaction checks for all confirmed active medicine pairs of a family member.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, payload.member_id)

    results = drug_service.check_member_interactions(user_id, payload.member_id)
    return {
        "success": True,
        "member_id": payload.member_id,
        "count": len(results),
        "data": results
    }


@router.get("/{member_id}")
async def get_member_interactions(
    member_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Retrieves interaction safety evidence results for a family member's active medicines.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    results = drug_service.get_cached_member_interactions(user_id, member_id)
    return {
        "success": True,
        "member_id": member_id,
        "count": len(results),
        "data": results
    }


@router.post("/check/{check_id}")
async def recheck_single_interaction(
    check_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Re-checks a single interaction check result against current source labeling data.
    """
    user_id = user.get("id")
    # Fetch existing check details if stored
    supabase_url = (os.getenv("SUPABASE_URL") or "http://localhost:8000").rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""

    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key
    }

    res = requests.get(f"{supabase_url}/rest/v1/drug_interaction_checks?id=eq.{check_id}&user_id=eq.{user_id}", headers=headers)
    if res.status_code != 200 or not res.json():
        raise HTTPException(status_code=404, detail="Interaction check record not found or forbidden")

    check_item = res.json()[0]
    member_id = check_item.get("family_member_id")
    verify_family_member_ownership(user_id, member_id)

    # Re-run check
    results = drug_service.check_member_interactions(user_id, member_id)
    return {"success": True, "data": results}
