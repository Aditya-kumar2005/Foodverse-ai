from decimal import Decimal, InvalidOperation
from hashlib import sha256
from threading import Lock
from time import monotonic
from typing import Any, Dict, List, Literal

import httpx


_FREE_MODEL_CACHE_TTL_SECONDS = 300
_FREE_MODEL_CACHE_MAX_ENTRIES = 256
_free_model_cache: Dict[tuple[str, str], tuple[float, List[Dict[str, Any]]]] = {}
_free_model_cache_lock = Lock()


class ModelCatalogError(RuntimeError):
    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def _has_verified_zero_pricing(pricing: Any) -> bool:
    if not isinstance(pricing, dict) or not {"prompt", "completion"}.issubset(pricing):
        return False

    for price in pricing.values():
        if price is None:
            return False
        try:
            amount = Decimal(str(price))
        except (InvalidOperation, ValueError):
            return False
        if not amount.is_finite() or amount != 0:
            return False
    return True


def filter_verified_free_models(
    payload: Any,
    purpose: Literal["vision", "chat"],
) -> List[Dict[str, Any]]:
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        return []

    required_input = "image" if purpose == "vision" else "text"
    models: List[Dict[str, Any]] = []
    for model in payload["data"]:
        if not isinstance(model, dict):
            continue
        architecture = model.get("architecture")
        supported_parameters = model.get("supported_parameters")
        endpoints = model.get("endpoints")
        if not isinstance(architecture, dict):
            continue
        input_modalities = architecture.get("input_modalities")
        output_modalities = architecture.get("output_modalities")
        if (
            not isinstance(input_modalities, list)
            or required_input not in input_modalities
            or not isinstance(output_modalities, list)
            or "text" not in output_modalities
            or not isinstance(supported_parameters, list)
            or "response_format" not in supported_parameters
            or not isinstance(endpoints, list)
            or "/api/v1/chat/completions" not in endpoints
            or not _has_verified_zero_pricing(model.get("pricing"))
        ):
            continue

        model_id = model.get("id")
        name = model.get("name")
        if not isinstance(model_id, str) or not isinstance(name, str):
            continue
        models.append(
            {
                "id": model_id,
                "name": name,
                "context_length": model.get("context_length"),
            }
        )

    return sorted(models, key=lambda model: (model["name"].casefold(), model["id"]))


def fetch_openrouter_free_models(
    api_key: str,
    purpose: Literal["vision", "chat"],
) -> List[Dict[str, Any]]:
    headers = {"Authorization": f"Bearer {api_key}"}
    try:
        key_response = httpx.get(
            "https://openrouter.ai/api/v1/key",
            headers=headers,
            timeout=20.0,
        )
    except httpx.TimeoutException as exc:
        raise ModelCatalogError(504, "OpenRouter key verification timed out. Try again.") from exc
    except httpx.HTTPError as exc:
        raise ModelCatalogError(502, "Could not verify the OpenRouter API key.") from exc

    if key_response.status_code in (401, 403):
        raise ModelCatalogError(400, "OpenRouter rejected this API key.")
    if key_response.status_code == 429:
        raise ModelCatalogError(429, "OpenRouter rate limit reached. Try again shortly.")
    if key_response.is_error:
        raise ModelCatalogError(502, f"OpenRouter key verification failed ({key_response.status_code}).")

    try:
        response = httpx.get(
            "https://openrouter.ai/api/v1/models",
            headers=headers,
            params={
                "input_modalities": "image" if purpose == "vision" else "text",
                "output_modalities": "text",
                "supported_parameters": "response_format",
            },
            timeout=20.0,
        )
    except httpx.TimeoutException as exc:
        raise ModelCatalogError(504, "OpenRouter model lookup timed out. Try again.") from exc
    except httpx.HTTPError as exc:
        raise ModelCatalogError(502, "Could not reach OpenRouter to load models.") from exc

    if response.status_code in (401, 403):
        raise ModelCatalogError(400, "OpenRouter rejected this API key.")
    if response.status_code == 429:
        raise ModelCatalogError(429, "OpenRouter rate limit reached. Try again shortly.")
    if response.is_error:
        raise ModelCatalogError(502, f"OpenRouter model lookup failed ({response.status_code}).")

    try:
        payload = response.json()
    except ValueError as exc:
        raise ModelCatalogError(502, "OpenRouter returned an invalid model catalog.") from exc
    return filter_verified_free_models(payload, purpose)


def get_cached_openrouter_free_models(
    api_key: str,
    purpose: Literal["vision", "chat"],
) -> List[Dict[str, Any]]:
    cache_key = (sha256(api_key.encode("utf-8")).hexdigest(), purpose)
    now = monotonic()
    with _free_model_cache_lock:
        cached = _free_model_cache.get(cache_key)
        if cached and cached[0] > now:
            return list(cached[1])

    models = fetch_openrouter_free_models(api_key, purpose)
    with _free_model_cache_lock:
        now = monotonic()
        expired_keys = [
            key for key, (expires_at, _) in _free_model_cache.items() if expires_at <= now
        ]
        for key in expired_keys:
            del _free_model_cache[key]
        if len(_free_model_cache) >= _FREE_MODEL_CACHE_MAX_ENTRIES:
            oldest_key = min(_free_model_cache, key=lambda key: _free_model_cache[key][0])
            del _free_model_cache[oldest_key]
        _free_model_cache[cache_key] = (
            now + _FREE_MODEL_CACHE_TTL_SECONDS,
            models,
        )
    return list(models)
