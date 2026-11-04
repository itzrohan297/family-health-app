import os
from dotenv import load_dotenv

load_dotenv()

# General AI Settings
AI_PROVIDER = os.getenv("AI_PROVIDER", "ollama")
# Zero-budget priority: Local Ollama -> Gemini Free Tier -> Local Deterministic Fallback. Paid APIs (OpenAI/Anthropic) are optional and disabled by default.
PROVIDER_PRIORITY = [p.strip().lower() for p in os.getenv("PROVIDER_PRIORITY", "ollama,gemini,local").split(",") if p.strip()]
CLOUD_MEDICAL_DATA_CONSENT = os.getenv("CLOUD_MEDICAL_DATA_CONSENT", "false").lower() in ["true", "1", "yes"]
GOOGLE_SEARCH_GROUNDING_ENABLED = os.getenv("GOOGLE_SEARCH_GROUNDING_ENABLED", "true").lower() in ["true", "1", "yes"]

# 1. Local Ollama Configuration
LOCAL_AI_BASE_URL = os.getenv("LOCAL_AI_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
LOCAL_AI_MODEL = os.getenv("LOCAL_AI_MODEL", "qwen2.5:0.5b")
try:
    LOCAL_AI_TIMEOUT_SECONDS = float(os.getenv("LOCAL_AI_TIMEOUT_SECONDS", "20"))
except ValueError:
    LOCAL_AI_TIMEOUT_SECONDS = 20.0

# 2. Google Gemini Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash").strip()
try:
    GEMINI_TIMEOUT_SECONDS = float(os.getenv("GEMINI_TIMEOUT_SECONDS", "15"))
except ValueError:
    GEMINI_TIMEOUT_SECONDS = 15.0
GEMINI_GROUNDING_ENABLED = os.getenv("GEMINI_GROUNDING_ENABLED", "true").lower() in ["true", "1", "yes"]

# 3. OpenAI Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
try:
    OPENAI_TIMEOUT_SECONDS = float(os.getenv("OPENAI_TIMEOUT_SECONDS", "15"))
except ValueError:
    OPENAI_TIMEOUT_SECONDS = 15.0

# 4. Anthropic Claude Configuration
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
ANTHROPIC_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-3-5-haiku-20241022").strip()
try:
    ANTHROPIC_TIMEOUT_SECONDS = float(os.getenv("ANTHROPIC_TIMEOUT_SECONDS", "15"))
except ValueError:
    ANTHROPIC_TIMEOUT_SECONDS = 15.0

# 5. OpenRouter Configuration
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "").strip()
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.1-8b-instruct").strip()
try:
    OPENROUTER_TIMEOUT_SECONDS = float(os.getenv("OPENROUTER_TIMEOUT_SECONDS", "15"))
except ValueError:
    OPENROUTER_TIMEOUT_SECONDS = 15.0
