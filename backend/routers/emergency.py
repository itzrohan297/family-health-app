from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from routers.reports import get_current_user
from services.emergency_service import emergency_service, EmergencyCard, PublicEmergencyCardView


router = APIRouter(
    prefix="/api/emergency",
    tags=["Emergency"]
)


class EmergencyCardUpdateRequest(BaseModel):
    enabled: Optional[bool] = None
    display_name: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: Optional[str] = None
    emergency_conditions: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    important_notes: Optional[str] = None
    visible_fields: Optional[Dict[str, bool]] = None
    current_medicines: Optional[List[Dict[str, Any]]] = None


@router.get("/card/{family_member_id}")
def get_emergency_card(
    family_member_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated endpoint: Fetches or creates emergency health card for family member.
    Enforces strict user ownership verification via RLS.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return emergency_service.get_or_create_card(user_id=user_id, family_member_id=family_member_id)


@router.put("/card/{card_id}")
def update_emergency_card(
    card_id: str,
    payload: EmergencyCardUpdateRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated endpoint: Updates emergency health card preferences, visible fields, or contact information.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    updates = payload.model_dump(exclude_unset=True)
    return emergency_service.update_card(user_id=user_id, card_id=card_id, updates=updates)


@router.post("/card/{card_id}/revoke")
def revoke_emergency_card_token(
    card_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated endpoint: Invalidates existing public QR token and generates a new random token.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return emergency_service.regenerate_token(user_id=user_id, card_id=card_id)


@router.get("/public/{public_token}")
def get_public_emergency_card(public_token: str):
    """
    Public unauthenticated endpoint: Resolves opaque QR token server-side and exposes ONLY permitted fields.
    Does NOT leak raw documents, OCR text, AI history, storage keys, or unselected fields.
    """
    return emergency_service.resolve_public_card(public_token=public_token)
