import os
import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(
    prefix="/api/users",
    tags=["Users"]
)

class SyncProfileRequest(BaseModel):
    id: str
    name: str
    phone_number: str

@router.post("/sync-profile")
async def sync_profile(req: SyncProfileRequest):
    supabase_url = os.getenv("SUPABASE_URL")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

    if not supabase_url or not service_key:
        raise HTTPException(status_code=500, detail="Supabase environment variables missing")

    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
    }

    # Upsert into public.users using service role key
    payload = [{
        "id": req.id,
        "name": req.name,
        "phone_number": req.phone_number or req.id
    }]

    url = f"{supabase_url}/rest/v1/users?on_conflict=id"
    res = requests.post(url, headers=headers, json=payload)

    if not res.ok:
        # If phone_number caused 409 conflict, try with phone_number = id
        payload[0]["phone_number"] = req.id
        retry_res = requests.post(url, headers=headers, json=payload)
        if not retry_res.ok:
            raise HTTPException(status_code=500, detail=f"Profile sync failed: {retry_res.text}")

    return {"success": True, "message": "User profile synchronized successfully"}
