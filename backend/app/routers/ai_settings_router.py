import hmac
from typing import Optional

from fastapi import APIRouter, Header, HTTPException

from app.config import get_settings
from app.schemas.ai_settings import AIModelCatalogRequest, AISettingsUpdate
from app.services.ai_model_catalog import ModelCatalogError, get_cached_openrouter_free_models
from app.services.ai_settings_store import ai_settings_store

router = APIRouter(prefix="/api/admin/ai-settings", tags=["AI Provider Settings"])
session_router = APIRouter(prefix="/api/ai-settings", tags=["AI Session Settings"])
SUPPORTED_PROVIDERS = ("openrouter", "openai", "anthropic", "gemini", "xai")


def _require_admin(authorization: Optional[str]) -> None:
    expected = get_settings().ai_settings_admin_token
    if not expected:
        raise HTTPException(status_code=503, detail="AI settings administration is not configured.")
    if len(expected) < 32:
        raise HTTPException(status_code=503, detail="AI settings admin token must be at least 32 characters.")
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Admin token required.")
    supplied = authorization.split(" ", 1)[1].strip()
    if not hmac.compare_digest(supplied.encode("utf-8"), expected.encode("utf-8")):
        raise HTTPException(status_code=401, detail="Invalid admin token.")


def _public_settings(config: dict) -> dict:
    stored_keys = config.get("api_keys", {})
    configured = [
        provider
        for provider in SUPPORTED_PROVIDERS
        if isinstance(stored_keys, dict) and bool(stored_keys.get(provider))
    ]
    if "gemini" not in configured and get_settings().gemini_api_key:
        configured.append("gemini")
    return {
        "vision": config.get("vision", {"provider": "openrouter", "model": ""}),
        "chat": config.get("chat", {"provider": "openrouter", "model": ""}),
        "configured_providers": configured,
        "persistent": ai_settings_store.persistent,
    }


def _free_models_response(request: AIModelCatalogRequest, api_key: str) -> dict:
    if request.provider != "openrouter":
        return {
            "models": [],
            "message": (
                "This provider does not publish per-model zero-price data through its model catalog. "
                "Free models cannot be verified here."
            ),
        }
    if not api_key:
        raise HTTPException(status_code=400, detail="Enter an OpenRouter API key to find verified free models.")

    try:
        models = get_cached_openrouter_free_models(api_key, request.purpose)
    except ModelCatalogError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    message = (
        "Free pricing is reported by OpenRouter's catalog; availability and rate limits may change."
        if models
        else "No models currently meet the verified free, text-output, and structured-response requirements."
    )
    return {"models": models, "message": message}


@router.get("")
def get_ai_settings(authorization: Optional[str] = Header(default=None)) -> dict:
    _require_admin(authorization)
    try:
        return _public_settings(ai_settings_store.get_config())
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/models")
def get_free_models(
    request: AIModelCatalogRequest,
    authorization: Optional[str] = Header(default=None),
) -> dict:
    _require_admin(authorization)
    try:
        config = ai_settings_store.get_config()
        stored_keys = config.get("api_keys", {})
        stored_key = stored_keys.get("openrouter", "") if isinstance(stored_keys, dict) else ""
        api_key = request.api_key.strip()
        if not api_key and isinstance(stored_key, str):
            api_key = stored_key.strip()
        return _free_models_response(request, api_key)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@session_router.post("/models")
def get_session_free_models(request: AIModelCatalogRequest) -> dict:
    return _free_models_response(request, request.api_key.strip())


@router.put("")
def update_ai_settings(
    request: AISettingsUpdate,
    authorization: Optional[str] = Header(default=None),
) -> dict:
    _require_admin(authorization)
    try:
        config = ai_settings_store.get_config()
        api_keys = config.get("api_keys", {})
        if not isinstance(api_keys, dict):
            raise RuntimeError("Stored AI provider settings have an invalid format.")

        for provider in request.clear_api_keys:
            api_keys.pop(provider, None)
        for provider, api_key in request.api_keys.items():
            if api_key.strip():
                api_keys[provider] = api_key.strip()

        if "gemini" not in api_keys and not get_settings().gemini_api_key:
            configured_after_update = set(api_keys)
        else:
            configured_after_update = set(api_keys) | {"gemini"}
        for purpose, target in (("vision", request.vision), ("chat", request.chat)):
            if target.provider not in configured_after_update:
                raise HTTPException(
                    status_code=400,
                    detail=f"Add an API key for {target.provider} before selecting it.",
                )
            if target.provider != "openrouter":
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Free pricing cannot be verified for {target.provider}. "
                        "Select a verified free model through OpenRouter."
                    ),
                )
            api_key = api_keys.get("openrouter")
            if not api_key:
                raise HTTPException(status_code=400, detail="Add an OpenRouter API key before selecting a free model.")
            try:
                free_models = get_cached_openrouter_free_models(api_key, purpose)
            except ModelCatalogError as exc:
                raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
            if target.model not in {model["id"] for model in free_models}:
                raise HTTPException(
                    status_code=400,
                    detail=f"The selected {purpose} model is not currently verified as free and supported.",
                )

        config.update(
            {
                "vision": request.vision.model_dump(),
                "chat": request.chat.model_dump(),
                "api_keys": api_keys,
            }
        )
        ai_settings_store.save_config(config)
        return _public_settings(config)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
