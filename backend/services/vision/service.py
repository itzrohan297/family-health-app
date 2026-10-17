import io
import os
import uuid
import datetime
import requests
from typing import Optional, Dict, Any
from fastapi import HTTPException
from PIL import Image
from dotenv import load_dotenv

from services.vision.base import (
    BaseVisionProvider,
    VisionHealthStatus,
    MedicineScanCandidate,
    MedicineScanResponse,
)
from services.vision.ollama_vision_provider import LocalOllamaVisionProvider
from services.vision.config import VISION_PROVIDER, LOCAL_VISION_BASE_URL, LOCAL_VISION_MODEL
from services.storage_service import storage_service

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


def make_supabase_request(method: str, url: str, **kwargs):
    session = requests.Session()
    adapter = requests.adapters.HTTPAdapter(max_retries=3)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session.request(method, url, **kwargs)


class MedicineVisionService:
    def __init__(self):
        self.provider = LocalOllamaVisionProvider(base_url=LOCAL_VISION_BASE_URL, model_name=LOCAL_VISION_MODEL)

    def get_health_status(self) -> VisionHealthStatus:
        return self.provider.health_check()

    def validate_image(self, image_bytes: bytes, filename: str):
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Uploaded image file is empty")

        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image file size exceeds maximum limit of 10MB")

        ext = (filename.split(".")[-1] if "." in filename else "").lower()
        if ext not in ["jpg", "jpeg", "png"]:
            raise HTTPException(status_code=400, detail="Unsupported image format. Allowed formats: JPG, JPEG, PNG")

        try:
            img = Image.open(io.BytesIO(image_bytes))
            img.verify()
        except Exception:
            raise HTTPException(status_code=400, detail="Corrupted or invalid image file. Unable to parse image data")

    def verify_family_member_ownership(self, user_id: str, family_member_id: str) -> Dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
            "apikey": SERVICE_ROLE_KEY
        }
        res = make_supabase_request("get", f"{SUPABASE_URL}/rest/v1/family_members?id=eq.{family_member_id}&user_id=eq.{user_id}", headers=headers)
        if res.status_code != 200 or not res.json():
            raise HTTPException(status_code=403, detail="Forbidden: You do not own this family member profile")

        return res.json()[0]

    def scan_medicine_photo(
        self,
        user_id: str,
        family_member_id: Optional[str],
        image_bytes: bytes,
        filename: str
    ) -> MedicineScanResponse:
        # 1. Validate image format, size, and readability
        self.validate_image(image_bytes, filename)

        # 2. Verify ownership if member_id is provided
        if family_member_id:
            self.verify_family_member_ownership(user_id, family_member_id)

        # 3. Store private image copy in Supabase Storage if member_id exists
        stored_file_key = None
        if family_member_id:
            try:
                stored_file_key = storage_service.upload_file(
                    file_bytes=image_bytes,
                    original_filename=filename,
                    member_id=family_member_id
                )
            except Exception as e:
                print(f"Storage upload warning for medicine scan: {e}")

        # 4. Process image using vision provider
        result = self.provider.scan_medicine_image(image_bytes, filename)

        return result


vision_service = MedicineVisionService()
