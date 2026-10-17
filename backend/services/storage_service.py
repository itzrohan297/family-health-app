import os
import uuid
import requests
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()


class StorageService:
    def __init__(self):
        self.supabase_url = (os.getenv("SUPABASE_URL") or "").rstrip("/")
        self.supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY") or ""
        self.bucket = "family-health-files"
        
        # Local storage root for zero-deadlock local disk persistence
        self.data_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
        self.storage_root = os.path.join(self.data_dir, "storage")
        os.makedirs(os.path.join(self.storage_root, self.bucket), exist_ok=True)

    def upload_file(
        self,
        file_bytes: bytes,
        original_filename: str,
        member_id: str
    ) -> str:
        ext = original_filename.split(".")[-1].lower() if "." in original_filename else "pdf"

        file_key = (
            f"reports/{member_id}/"
            f"{datetime.now().strftime('%Y%m%d')}_"
            f"{uuid.uuid4().hex[:8]}.{ext}"
        )

        # 1. Always write directly to local storage to guarantee 0-latency and zero loopback deadlock
        local_target = os.path.join(self.storage_root, self.bucket, file_key)
        os.makedirs(os.path.dirname(local_target), exist_ok=True)
        with open(local_target, "wb") as f:
            f.write(file_bytes)

        # 2. If a remote Supabase instance is configured (not localhost), sync to remote with bounded timeout
        if self.supabase_url and not any(h in self.supabase_url for h in ["localhost", "127.0.0.1", "0.0.0.0"]):
            url = f"{self.supabase_url}/storage/v1/object/{self.bucket}/{file_key}"
            headers = {
                "Authorization": f"Bearer {self.supabase_key}",
                "apikey": self.supabase_key,
                "Content-Type": self._get_content_type(ext),
            }
            try:
                response = requests.post(
                    url,
                    headers=headers,
                    data=file_bytes,
                    timeout=(5, 15)
                )
                if not response.ok:
                    print(f"Warning: Remote Supabase Storage sync failed: {response.status_code}")
            except Exception as e:
                print(f"Warning: Remote Supabase Storage sync exception: {e}")

        return file_key

    def _get_content_type(self, ext: str) -> str:
        types = {
            "pdf": "application/pdf",
            "jpg": "image/jpeg",
            "jpeg": "image/jpeg",
            "png": "image/png"
        }
        return types.get(ext, "application/octet-stream")


storage_service = StorageService()