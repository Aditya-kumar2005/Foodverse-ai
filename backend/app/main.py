from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.middleware.ai_session_settings import AISessionSettingsMiddleware
from app.routers import ai_settings_router, pantry_router, privacy_router, recipe_router, scan_router

settings = get_settings()
is_prod = settings.environment.lower() == "production"

app = FastAPI(
    title=settings.app_name,
    version="1.2.0",
    description="Clean, Security-Hardened Multimodal Food Intelligence API.",
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.parsed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-User-Id", "X-FoodVerse-AI-Settings"],
)
app.add_middleware(AISessionSettingsMiddleware)

app.include_router(scan_router.router)
app.include_router(pantry_router.router)
app.include_router(recipe_router.router)
app.include_router(privacy_router.router)
app.include_router(ai_settings_router.router)
app.include_router(ai_settings_router.session_router)


@app.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "environment": settings.environment,
    }
