import os
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Query

from services.timeline_service import timeline_service
from routers.medicines import get_current_user, verify_family_member_ownership

router = APIRouter(prefix="/api/timeline", tags=["timeline"])


@router.get("")
async def get_family_member_timeline(
    member_id: str = Query(...),
    event_type: Optional[str] = Query(None),
    sort_order: str = Query("desc"),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Retrieves the chronological, source-traceable medical timeline for a family member.
    Enforces strict Supabase ownership & authorization checks.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    events = timeline_service.get_member_timeline(
        user_id=user_id,
        member_id=member_id,
        event_type_filter=event_type,
        sort_order=sort_order
    )

    return {
        "success": True,
        "member_id": member_id,
        "count": len(events),
        "data": events
    }
