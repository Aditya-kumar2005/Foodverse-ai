from contextvars import ContextVar, Token
from typing import Optional

from pydantic import ValidationError
from starlette.datastructures import Headers
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from app.schemas.ai_settings import AISessionSettings
from app.services.ai_model_catalog import ModelCatalogError, get_cached_openrouter_free_models

AI_SESSION_SETTINGS_HEADER = "x-foodverse-ai-settings"
MAX_AI_SESSION_SETTINGS_BYTES = 4096

_current_ai_session_settings: ContextVar[Optional[AISessionSettings]] = ContextVar(
    "current_ai_session_settings",
    default=None,
)


def get_ai_session_settings() -> Optional[AISessionSettings]:
    return _current_ai_session_settings.get()


class AISessionSettingsMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        raw_settings = Headers(scope=scope).get(AI_SESSION_SETTINGS_HEADER)
        if not raw_settings:
            await self.app(scope, receive, send)
            return
        if len(raw_settings.encode("utf-8")) > MAX_AI_SESSION_SETTINGS_BYTES:
            await JSONResponse(
                {"detail": "AI session settings exceed the request limit."},
                status_code=413,
            )(scope, receive, send)
            return

        try:
            session_settings = AISessionSettings.model_validate_json(raw_settings)
        except ValidationError:
            await JSONResponse(
                {"detail": "AI session settings are invalid. Reopen AI Settings and save them again."},
                status_code=400,
            )(scope, receive, send)
            return

        purpose = self._request_purpose(scope)
        if purpose:
            target = getattr(session_settings, purpose)
            if target.provider != "openrouter":
                await JSONResponse(
                    {
                        "detail": (
                            "This provider's catalog does not verify zero pricing. "
                            "Choose a verified free OpenRouter model."
                        )
                    },
                    status_code=400,
                )(scope, receive, send)
                return
            try:
                models = get_cached_openrouter_free_models(target.api_key, purpose)
            except ModelCatalogError as exc:
                await JSONResponse({"detail": exc.detail}, status_code=exc.status_code)(
                    scope,
                    receive,
                    send,
                )
                return
            if target.model not in {model["id"] for model in models}:
                await JSONResponse(
                    {
                        "detail": (
                            "The selected model is no longer verified as free and supported. "
                            "Refresh the model list in AI Settings."
                        )
                    },
                    status_code=400,
                )(scope, receive, send)
                return

        token: Token[Optional[AISessionSettings]] = _current_ai_session_settings.set(session_settings)
        try:
            await self.app(scope, receive, send)
        finally:
            _current_ai_session_settings.reset(token)

    @staticmethod
    def _request_purpose(scope: Scope) -> Optional[str]:
        path = scope.get("path", "")
        method = scope.get("method", "")
        if method != "POST":
            return None
        if path == "/api/scan/image":
            return "vision"
        if path in {"/api/scan/voice", "/api/recipes/generate"}:
            return "chat"
        return None
