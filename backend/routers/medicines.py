import os
import requests
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Header, Query, UploadFile, File, Form
from pydantic import BaseModel

from services.medicine_service import medicine_service
from services.vision.service import vision_service

router = APIRouter(prefix="/api/medicines", tags=["medicines"])

SUPABASE_URL = os.getenv("SUPABASE_URL", "http://localhost:8000")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """
    Validates user authentication JWT header from frontend.
    Returns user payload or raises HTTP 401.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = authorization.split(" ")[1]
    supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
    anon_key = os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY") or SERVICE_ROLE_KEY

    headers = {
        "Authorization": f"Bearer {token}",
        "apikey": anon_key
    }

    user_res = requests.get(f"{supabase_url}/auth/v1/user", headers=headers)
    if user_res.status_code != 200 or not user_res.json():
        raise HTTPException(status_code=401, detail="Invalid auth token or expired session")

    return user_res.json()


def verify_family_member_ownership(user_id: str, member_id: str):
    """
    Strict RLS & Authorization: Ensures user owns the family member record.
    """
    supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY

    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key
    }

    res = requests.get(f"{supabase_url}/rest/v1/family_members?id=eq.{member_id}&user_id=eq.{user_id}", headers=headers)
    if res.status_code != 200 or not res.json():
        raise HTTPException(status_code=403, detail="Forbidden: You do not own this family member record")


class ConfirmMedicineRequest(BaseModel):
    medicine_id: str
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    strength: Optional[str] = None
    form: Optional[str] = None
    frequency: Optional[str] = None
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_user_edited: bool = False
    timezone: str = "UTC"


class CreateManualMedicineRequest(BaseModel):
    member_id: str
    medicine_name: str
    dosage: Optional[str] = None
    strength: Optional[str] = None
    form: Optional[str] = None
    frequency: Optional[str] = None
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    reminders: List[Any] = []
    timezone: str = "UTC"


class UpdateStatusRequest(BaseModel):
    status: str  # 'active', 'completed', 'stopped'


class SetRemindersRequest(BaseModel):
    reminder_times: List[Any]
    timezone: str = "UTC"


class LogDoseRequest(BaseModel):
    scheduled_date: str
    scheduled_time: str
    action: str  # 'taken' or 'skipped'
    timezone: str = "UTC"


class ToggleReminderRequest(BaseModel):
    reminder_time: str
    enabled: bool


@router.get("")
async def list_medicines(
    member_id: str = Query(...),
    status: Optional[str] = Query(None),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Fetches all medicines for a family member with strict ownership checks.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    medicines = medicine_service.list_medicines(member_id, status_filter=status)
    return {"success": True, "data": medicines}


@router.post("/confirm")
async def confirm_medicine(
    payload: ConfirmMedicineRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Confirms a detected medicine ('needs_confirmation' -> 'active').
    Applies optional user edits without erasing source document traceability.
    """
    med = medicine_service.confirm_medicine(payload.medicine_id, payload.model_dump())
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found or update failed")

    user_id = user.get("id")
    verify_family_member_ownership(user_id, med["member_id"])

    return {"success": True, "data": med}


@router.post("/manual")
async def create_manual_medicine(
    payload: CreateManualMedicineRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Creates a new manual active medicine record entered directly by the user.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, payload.member_id)

    med = medicine_service.create_manual_medicine(payload.member_id, payload.model_dump())
    return {"success": True, "data": med}


@router.patch("/{medicine_id}/status")
async def update_medicine_status(
    medicine_id: str,
    payload: UpdateStatusRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Updates medicine status ('active', 'completed', 'stopped') while retaining full historical traceability.
    """
    if payload.status not in ["active", "completed", "stopped"]:
        raise HTTPException(status_code=400, detail="Invalid status value")

    updated = medicine_service.update_medicine_status(medicine_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Medicine not found")

    user_id = user.get("id")
    verify_family_member_ownership(user_id, updated["member_id"])

    return {"success": True, "data": updated}


@router.delete("/{medicine_id}")
async def ignore_medicine(
    medicine_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Ignores or deletes a medicine record.
    """
    success = medicine_service.delete_medicine(medicine_id)
    return {"success": success}


@router.post("/{medicine_id}/reminders")
async def set_medicine_reminders(
    medicine_id: str,
    payload: SetRemindersRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Configures user-chosen dose reminder times for a medicine.
    """
    updated = medicine_service.set_reminders(medicine_id, payload.reminder_times, payload.timezone)
    if not updated:
        raise HTTPException(status_code=404, detail="Medicine not found")

    user_id = user.get("id")
    verify_family_member_ownership(user_id, updated["member_id"])

    return {"success": True, "data": updated}


@router.patch("/{medicine_id}/reminders/toggle")
async def toggle_medicine_reminder(
    medicine_id: str,
    payload: ToggleReminderRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Enables or disables a specific reminder time for a medicine without altering dose history.
    """
    updated = medicine_service.toggle_reminder(medicine_id, payload.reminder_time, payload.enabled)
    if not updated:
        raise HTTPException(status_code=404, detail="Medicine not found")

    user_id = user.get("id")
    verify_family_member_ownership(user_id, updated["member_id"])

    return {"success": True, "data": updated}


@router.get("/doses/today")
async def get_todays_doses(
    member_id: str = Query(...),
    date: Optional[str] = Query(None),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Fetches today's scheduled doses for active medicines with computed status (UPCOMING, DUE, TAKEN, SKIPPED, MISSED).
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    doses = medicine_service.get_todays_doses(member_id, target_date=date)
    return {"success": True, "data": doses}


@router.post("/{medicine_id}/doses/log")
async def log_dose_action(
    medicine_id: str,
    payload: LogDoseRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Logs a dose action ('taken' or 'skipped') for a scheduled date and time.
    """
    if payload.action not in ["taken", "skipped"]:
        raise HTTPException(status_code=400, detail="Invalid dose action. Must be 'taken' or 'skipped'")

    user_id = user.get("id")
    updated_med = medicine_service.log_dose_action(
        medicine_id=medicine_id,
        user_id=user_id,
        scheduled_date=payload.scheduled_date,
        scheduled_time=payload.scheduled_time,
        action=payload.action,
        tz_name=payload.timezone
    )
    if not updated_med:
        raise HTTPException(status_code=404, detail="Medicine not found")

    verify_family_member_ownership(user_id, updated_med["member_id"])
    return {"success": True, "data": updated_med}


@router.get("/doses/history")
async def get_dose_history(
    member_id: str = Query(...),
    medicine_id: Optional[str] = Query(None),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Fetches database-backed dose history for a family member.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    history = medicine_service.get_dose_history(member_id, medicine_id_filter=medicine_id)
    return {"success": True, "data": history}


@router.get("/reminders/upcoming")
async def get_upcoming_reminders(
    member_id: str = Query(...),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Fetches upcoming daily reminders for active medicines for a family member.
    """
    user_id = user.get("id")
    verify_family_member_ownership(user_id, member_id)

    upcoming = medicine_service.get_upcoming_reminders(member_id)
    return {"success": True, "data": upcoming}


@router.get("/vision-health")
async def get_vision_health():
    """
    Returns structured vision engine capability and model health check.
    """
    return vision_service.get_health_status()


@router.post("/scan")
async def scan_medicine_photo(
    file: UploadFile = File(...),
    member_id: Optional[str] = Form(None),
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Scans a medicine label/photo using local vision processing pipeline.
    Validates image, checks family member ownership if specified, and extracts candidate medicine information for user review.
    Does NOT automatically create or activate a medicine without user confirmation.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid user authentication token")

    image_bytes = await file.read()
    filename = file.filename or "medicine_photo.jpg"

    return vision_service.scan_medicine_photo(
        user_id=user_id,
        family_member_id=member_id,
        image_bytes=image_bytes,
        filename=filename
    )
