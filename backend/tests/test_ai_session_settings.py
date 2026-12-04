import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.responses import JSONResponse

from app.agents.supervisor_agent import SupervisorAgent
from app.middleware.ai_session_settings import (
    AISessionSettingsMiddleware,
    get_ai_session_settings,
)
from app.routers.ai_settings_router import session_router


class CapturingApp:
    def __init__(self) -> None:
        self.settings = None

    async def __call__(self, scope, receive, send) -> None:
        self.settings = get_ai_session_settings()
        await JSONResponse({"ok": True})(scope, receive, send)


def make_scope(path: str, selected_vision_model: str = "vision-free") -> dict:
    session_settings = {
        "vision": {
            "provider": "openrouter",
            "model": selected_vision_model,
            "api_key": "test-key",
        },
        "chat": {
            "provider": "openrouter",
            "model": "chat-free",
            "api_key": "test-key",
        },
    }
    return {
        "type": "http",
        "method": "POST",
        "path": path,
        "headers": [
            (
                b"x-foodverse-ai-settings",
                json.dumps(session_settings).encode("utf-8"),
            )
        ],
    }


async def invoke_middleware(middleware, scope: dict) -> list[dict]:
    messages = []

    async def receive() -> dict:
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message: dict) -> None:
        messages.append(message)

    await middleware(scope, receive, send)
    return messages


class AISessionSettingsMiddlewareTests(unittest.TestCase):
    @patch("app.middleware.ai_session_settings.get_cached_openrouter_free_models")
    def test_attaches_validated_session_settings_to_current_request(self, get_models) -> None:
        get_models.return_value = [{"id": "vision-free"}]
        app = CapturingApp()
        middleware = AISessionSettingsMiddleware(app)

        asyncio.run(invoke_middleware(middleware, make_scope("/api/scan/image")))

        self.assertEqual(app.settings.vision.model, "vision-free")
        self.assertIsNone(get_ai_session_settings())

    @patch("app.middleware.ai_session_settings.get_cached_openrouter_free_models")
    def test_session_settings_reach_synchronous_inference_routes(self, get_models) -> None:
        get_models.return_value = [{"id": "vision-free"}]
        app = FastAPI()
        app.add_middleware(AISessionSettingsMiddleware)

        @app.post("/api/scan/image")
        def inference_route() -> dict:
            session_settings = get_ai_session_settings()
            return {"model": session_settings.vision.model if session_settings else None}

        with TestClient(app) as client:
            response = client.post(
                "/api/scan/image",
                headers={
                    "X-FoodVerse-AI-Settings": json.dumps(
                        {
                            "vision": {
                                "provider": "openrouter",
                                "model": "vision-free",
                                "api_key": "test-key",
                            },
                            "chat": {
                                "provider": "openrouter",
                                "model": "chat-free",
                                "api_key": "test-key",
                            },
                        }
                    )
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"model": "vision-free"})

    def test_free_model_catalog_is_public_without_an_admin_token(self) -> None:
        app = FastAPI()
        app.include_router(session_router)

        with TestClient(app) as client:
            response = client.post(
                "/api/ai-settings/models",
                json={"provider": "openai", "purpose": "chat"},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["models"], [])
        self.assertIn("zero-price", response.json()["message"])

    @patch("app.middleware.ai_session_settings.get_cached_openrouter_free_models")
    def test_rejects_models_outside_the_verified_free_catalog(self, get_models) -> None:
        get_models.return_value = [{"id": "vision-free"}]
        app = CapturingApp()
        middleware = AISessionSettingsMiddleware(app)

        messages = asyncio.run(
            invoke_middleware(
                middleware,
                make_scope("/api/scan/image", selected_vision_model="paid-model"),
            )
        )

        self.assertIsNone(app.settings)
        self.assertEqual(messages[0]["status"], 400)


class SessionImageCacheTests(unittest.TestCase):
    @patch("app.agents.supervisor_agent.compute_image_hash", return_value="image-hash")
    @patch("app.agents.supervisor_agent.preprocess_image", return_value=(b"processed", {}))
    @patch("app.agents.supervisor_agent.get_ai_session_settings", return_value=object())
    def test_session_model_results_do_not_use_the_shared_scan_cache(
        self,
        _get_session_settings: Mock,
        _preprocess_image: Mock,
        _compute_image_hash: Mock,
    ) -> None:
        supervisor = SupervisorAgent.__new__(SupervisorAgent)
        supervisor.memory = Mock()
        supervisor.vision = Mock()
        supervisor.vision.analyze_freshness.return_value = SimpleNamespace(
            model_dump=lambda: {"freshness_score": 90}
        )
        supervisor.nutrition = Mock()
        supervisor.chef = Mock()

        result, _ = supervisor.process_image_scan(
            user_id="test-user",
            scan_mode="freshness",
            raw_bytes=b"image",
            persist_log=False,
        )

        self.assertEqual(result["freshness_score"], 90)
        supervisor.memory.get_cached_result.assert_not_called()
        supervisor.memory.cache_result.assert_not_called()


if __name__ == "__main__":
    unittest.main()
