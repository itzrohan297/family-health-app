from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Request, Response, Header, Query
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from routers.reports import get_current_user
from services.whatsapp_service import whatsapp_service


router = APIRouter(
    prefix="/api/whatsapp",
    tags=["WhatsApp"]
)


class WhatsAppLinkCodeRequest(BaseModel):
    phone_number: Optional[str] = None


class WhatsAppVerifyLinkRequest(BaseModel):
    phone_number: str
    link_code: str


@router.get("/webhook")
def verify_whatsapp_webhook(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
):
    """
    Official Meta WhatsApp Webhook Verification Endpoint.
    Validates hub.mode == 'subscribe' and hub.verify_token.
    Returns plain text hub.challenge on success.
    """
    challenge_result = whatsapp_service.verify_webhook_challenge(
        mode=hub_mode,
        token=hub_verify_token,
        challenge=hub_challenge
    )
    return PlainTextResponse(content=challenge_result)


@router.post("/webhook")
async def receive_whatsapp_webhook(
    request: Request,
    x_hub_signature_256: Optional[str] = Header(None, alias="x-hub-signature-256")
):
    """
    Official Meta WhatsApp Webhook Payload Endpoint.
    Receives incoming text messages, validates HMAC signature, prevents duplicate message execution,
    and routes queries to existing medical AI context builder.
    """
    raw_body = await request.body()
    if not whatsapp_service.validate_signature(raw_body, x_hub_signature_256):
        raise HTTPException(status_code=403, detail="Invalid HMAC SHA256 webhook signature")

    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload structure")

    results = whatsapp_service.handle_webhook_payload(payload)
    return {"status": "processed", "results": results}


@router.post("/link-code")
def request_whatsapp_link_code(
    payload: WhatsAppLinkCodeRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated dashboard endpoint to generate a 6-digit WhatsApp account linking OTP.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return whatsapp_service.generate_link_code(user_id=user_id, phone_number=payload.phone_number)


@router.post("/verify-link")
def verify_whatsapp_link(
    payload: WhatsAppVerifyLinkRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated dashboard endpoint to verify WhatsApp number & link OTP.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return whatsapp_service.verify_link(
        user_id=user_id,
        phone_number=payload.phone_number,
        link_code=payload.link_code
    )


@router.get("/status")
def get_whatsapp_status(
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated dashboard endpoint to fetch current user's WhatsApp connection status.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return whatsapp_service.get_user_status(user_id=user_id)


@router.delete("/disconnect")
def disconnect_whatsapp(
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authenticated dashboard endpoint to disconnect WhatsApp integration.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="User authentication required")

    return whatsapp_service.disconnect_user(user_id=user_id)
