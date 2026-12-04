import unittest
from unittest.mock import Mock, patch

import httpx

from app.services.ai_model_catalog import (
    ModelCatalogError,
    fetch_openrouter_free_models,
    filter_verified_free_models,
)


def model(
    model_id: str,
    input_modalities: list[str],
    pricing: dict[str, str],
    supported_parameters: list[str] | None = None,
) -> dict:
    return {
        "id": model_id,
        "name": model_id,
        "architecture": {
            "input_modalities": input_modalities,
            "output_modalities": ["text"],
        },
        "pricing": pricing,
        "supported_parameters": (
            ["response_format"] if supported_parameters is None else supported_parameters
        ),
        "endpoints": ["/api/v1/chat/completions"],
    }


class FilterVerifiedFreeModelsTests(unittest.TestCase):
    def test_selects_zero_cost_chat_models_that_support_json_mode(self) -> None:
        payload = {
            "data": [
                model("free-chat", ["text"], {"prompt": "0", "completion": "0"}),
                model("paid-chat", ["text"], {"prompt": "0.1", "completion": "0"}),
                model("no-json", ["text"], {"prompt": "0", "completion": "0"}, []),
            ]
        }

        result = filter_verified_free_models(payload, "chat")

        self.assertEqual([entry["id"] for entry in result], ["free-chat"])

    def test_vision_requires_image_input_and_zero_cost_for_every_price_field(self) -> None:
        payload = {
            "data": [
                model("free-vision", ["text", "image"], {"prompt": "0", "completion": "0", "image": "0"}),
                model("paid-images", ["text", "image"], {"prompt": "0", "completion": "0", "image": "0.01"}),
                model("text-only", ["text"], {"prompt": "0", "completion": "0"}),
            ]
        }

        result = filter_verified_free_models(payload, "vision")

        self.assertEqual([entry["id"] for entry in result], ["free-vision"])

    def test_unknown_price_or_malformed_catalog_is_not_assumed_free(self) -> None:
        payload = {
            "data": [
                model("unknown-price", ["text"], {"prompt": "0", "completion": None}),
            ]
        }

        self.assertEqual(filter_verified_free_models(payload, "chat"), [])
        self.assertEqual(filter_verified_free_models({"models": []}, "chat"), [])


class FetchOpenRouterFreeModelsTests(unittest.TestCase):
    @patch("app.services.ai_model_catalog.httpx.get")
    def test_verifies_key_before_loading_models(self, get: Mock) -> None:
        get.side_effect = [
            httpx.Response(200, json={"data": {"label": "test-key"}}),
            httpx.Response(
                200,
                json={"data": [model("free-chat", ["text"], {"prompt": "0", "completion": "0"})]},
            ),
        ]

        result = fetch_openrouter_free_models("test-key", "chat")

        self.assertEqual([entry["id"] for entry in result], ["free-chat"])
        self.assertEqual(get.call_count, 2)
        self.assertEqual(get.call_args_list[0].args[0], "https://openrouter.ai/api/v1/key")
        self.assertEqual(get.call_args_list[0].kwargs["headers"]["Authorization"], "Bearer test-key")

    @patch("app.services.ai_model_catalog.httpx.get")
    def test_rejects_invalid_key_without_loading_catalog(self, get: Mock) -> None:
        get.return_value = httpx.Response(401)

        with self.assertRaises(ModelCatalogError) as raised:
            fetch_openrouter_free_models("invalid-key", "chat")

        self.assertEqual(raised.exception.status_code, 400)
        self.assertEqual(get.call_count, 1)


if __name__ == "__main__":
    unittest.main()
