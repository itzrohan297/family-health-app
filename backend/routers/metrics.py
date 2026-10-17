import os
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Query

from services.metrics_service import metrics_service
from routers.medicines import get_current_user, verify_family_member_ownership

router = APIRouter(prefix="/api/metrics", tags=["health-metrics"])


@router.get("/names")
async def get_available_metric_names(
    member_id: str = Query(...),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Returns unique medical metric names extracted from health reports for a family member.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    names = metrics_service.get_available_metric_names(user_id, member_id)
    return {
        "success": True,
        "member_id": member_id,
        "count": len(names),
        "data": names
    }


@router.get("/trend")
async def get_metric_trend(
    member_id: str = Query(...),
    metric_name: str = Query(...),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Calculates historical numerical trend, absolute change, percentage change, and chart series for a metric.
    Enforces unit safety, date safety, composite BP parsing, and strict RLS ownership.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    trend_data = metrics_service.calculate_metric_trend(user_id, member_id, metric_name)
    return {
        "success": True,
        "member_id": member_id,
        "data": trend_data
    }
