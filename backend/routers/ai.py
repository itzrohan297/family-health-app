from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException

from routers.reports import get_current_user
from services.ai.base import AIHealthStatus, AIChatRequest, AIChatResponse
from services.ai.service import ai_service
from services.ai.router import ai_router

router = APIRouter(
    prefix="/api/ai",
    tags=["AI"]
)


@router.get("/health", response_model=AIHealthStatus)
def get_ai_health():
    """
    Returns structured provider health, model status, and capability matrix for active provider.
    """
    return ai_service.get_health_status()


@router.get("/providers", response_model=List[AIHealthStatus])
def get_all_providers():
    """
    Returns health status, capabilities, and local/cloud classification for all registered providers.
    """
    return ai_service.get_all_providers(test_live=False)


@router.post("/providers/test", response_model=List[AIHealthStatus])
def test_all_provider_connections():
    """
    Executes live verification checks across all configured providers.
    Measures latency and confirms actual connectivity.
    """
    return ai_service.get_all_providers(test_live=True)


@router.get("/config")
def get_ai_config():
    """
    Returns sanitized startup configuration report (no secret keys).
    """
    return ai_router.get_startup_report()


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    request: AIChatRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Authorized, context-bounded health assistant chat endpoint with multi-provider routing,
    optional Google Search grounding, and automatic failover.
    """
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid user authentication payload")

    return ai_service.chat(user_id=user_id, request=request)
