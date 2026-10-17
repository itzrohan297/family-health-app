import os
from dotenv import load_dotenv

load_dotenv()

VISION_PROVIDER = os.getenv("VISION_PROVIDER", "ollama_vision")
LOCAL_VISION_BASE_URL = os.getenv("LOCAL_VISION_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
LOCAL_VISION_MODEL = os.getenv("LOCAL_VISION_MODEL", "moondream")
try:
    LOCAL_VISION_TIMEOUT_SECONDS = float(os.getenv("LOCAL_VISION_TIMEOUT_SECONDS", "60"))
except ValueError:
    LOCAL_VISION_TIMEOUT_SECONDS = 60.0
