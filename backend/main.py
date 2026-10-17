import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers.reports import router as reports_router
from routers.users import router as users_router
from routers.medicines import router as medicines_router
from routers.drugs import router as drugs_router
from routers.timeline import router as timeline_router
from routers.metrics import router as metrics_router
from routers.ai import router as ai_router
from routers.whatsapp import router as whatsapp_router
from routers.emergency import router as emergency_router
from routers.auth import router as auth_router
from routers.rest import router as rest_router
from routers.storage import router as storage_router


app = FastAPI(
    title="Family Health API",
    version="1.0.0"
)

cors_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "https://family-health-app-ashen.vercel.app",
]

frontend_env = os.getenv("FRONTEND_URL")
if frontend_env and frontend_env not in cors_origins:
    cors_origins.append(frontend_env)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(reports_router)
app.include_router(users_router)
app.include_router(medicines_router)
app.include_router(drugs_router)
app.include_router(timeline_router)
app.include_router(metrics_router)
app.include_router(ai_router)
app.include_router(whatsapp_router)
app.include_router(emergency_router)
app.include_router(auth_router)
app.include_router(rest_router)
app.include_router(storage_router)


@app.get("/")
def root():
    return {
        "status": "Family Health API is running! 🏥"
    }