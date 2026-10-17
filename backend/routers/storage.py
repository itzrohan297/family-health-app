import os
import shutil
from typing import Optional
from fastapi import APIRouter, Request, Response, Header, HTTPException
from fastapi.responses import JSONResponse, FileResponse

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
STORAGE_ROOT = os.path.join(DATA_DIR, "storage")

os.makedirs(STORAGE_ROOT, exist_ok=True)

router = APIRouter(prefix="/storage/v1", tags=["Storage"])

@router.post("/object/{bucket}/{file_path:path}")
async def upload_storage_object(
    bucket: str,
    file_path: str,
    request: Request,
    authorization: Optional[str] = Header(None)
):
    bucket_dir = os.path.join(STORAGE_ROOT, bucket)
    target_path = os.path.join(bucket_dir, file_path)
    os.makedirs(os.path.dirname(target_path), exist_ok=True)

    body = await request.body()
    with open(target_path, "wb") as f:
        f.write(body)

    return JSONResponse(status_code=200, content={"Key": f"{bucket}/{file_path}"})

@router.get("/object/{bucket}/{file_path:path}")
async def get_storage_object(bucket: str, file_path: str):
    target_path = os.path.join(STORAGE_ROOT, bucket, file_path)
    if not os.path.exists(target_path):
        return JSONResponse(status_code=404, content={"message": "Object not found"})
    return FileResponse(target_path)

@router.get("/object/public/{bucket}/{file_path:path}")
async def get_public_storage_object(bucket: str, file_path: str):
    target_path = os.path.join(STORAGE_ROOT, bucket, file_path)
    if not os.path.exists(target_path):
        return JSONResponse(status_code=404, content={"message": "Object not found"})
    return FileResponse(target_path)

@router.post("/object/sign/{bucket}/{file_path:path}")
async def sign_storage_object(bucket: str, file_path: str):
    target_path = os.path.join(STORAGE_ROOT, bucket, file_path)
    if not os.path.exists(target_path):
        # Even if not yet written, return the signed URL path so client can access once created
        pass
    signed_url = f"/storage/v1/object/{bucket}/{file_path}"
    return JSONResponse(status_code=200, content={"signedURL": signed_url})

@router.delete("/object/{bucket}/{file_path:path}")
async def delete_storage_object(bucket: str, file_path: str):
    target_path = os.path.join(STORAGE_ROOT, bucket, file_path)
    if os.path.exists(target_path):
        os.remove(target_path)
    return JSONResponse(status_code=200, content={"message": "Object deleted"})
