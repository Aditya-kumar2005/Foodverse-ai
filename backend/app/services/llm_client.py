import base64
import json
from typing import Any, Dict, Optional, Type
from google import genai
from google.genai import types
import httpx
from pydantic import BaseModel
from app.config import get_settings
from app.middleware.ai_session_settings import get_ai_session_settings
from app.security.sanitizer import anonymize_pii, sanitize_output_payload
from app.services.ai_settings_store import ai_settings_store


class LLMClient:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: Optional[genai.Client] = None
        if self.settings.gemini_api_key:
            self._client = genai.Client(api_key=self.settings.gemini_api_key)

    def _fallback_payload(self, schema_cls: Type[BaseModel]) -> Dict[str, Any]:
        if schema_cls.__name__ == "NutritionScanResponse":
            return {
                "meal_title": "Paneer & Millet Power Bowl",
                "total_calories": 480,
                "protein_g": 24.0,
                "carbs_g": 54.0,
                "fat_g": 16.0,
                "items": [
                    {
                        "name": "Grilled Paneer & Quinoa Millet Bowl",
                        "portion_estimate": "1 bowl (~300g)",
                        "calories": 480,
                        "protein_g": 24.0,
                        "carbs_g": 54.0,
                        "fat_g": 16.0,
                    }
                ],
                "dietary_notes": ["High-protein vegetarian meal • Add GEMINI_API_KEY in backend/.env for live vision."],
                "cached": False,
            }
        if schema_cls.__name__ == "FreshnessScanResponse":
            return {
                "item_name": "Fresh Baby Spinach & Tomatoes",
                "freshness_score": 91,
                "estimated_shelf_life_days": 4,
                "spoilage_signs": ["Crisp leaves, firm skin, no visible bruising"],
                "storage_tip": "Store unwashed in a paper-towel lined breathable container in the crisper drawer.",
            }
        if schema_cls.__name__ == "HygieneScanResponse":
            return {
                "hygiene_grade": "A",
                "hygiene_score": 92,
                "hazards_detected": [],
                "action_steps": ["Keep raw and ready-to-eat boards separated and sanitize surfaces after prep."],
            }
        if schema_cls.__name__ == "LabelScanResponse":
            return {
                "product_name": "Roasted Multigrain Crunch",
                "serving_calories": 165,
                "sugar_level": "low",
                "sodium_level": "moderate",
                "allergen_alerts": [],
                "key_ingredients_summary": "Whole oats, sorghum, chickpeas, cold-pressed sunflower oil, rock salt.",
            }
        return {
            "title": "15-Minute Spiced Paneer & Spinach Skillet",
            "prep_minutes": 15,
            "calories_per_serving": 390,
            "ingredients": [
                {"name": "Fresh Spinach", "quantity": "2 cups", "from_pantry": True},
                {"name": "Cottage Cheese (Paneer)", "quantity": "150g cubed", "from_pantry": True},
                {"name": "Garlic & Cumin", "quantity": "1 tsp", "from_pantry": False},
            ],
            "steps": [
                {"step_number": 1, "instruction": "Dice paneer into bite-size cubes and rinse fresh spinach leaves.", "timer_seconds": 180},
                {"step_number": 2, "instruction": "Saute cumin and garlic in 1 tsp olive oil, add paneer and sear until golden.", "timer_seconds": 300},
                {"step_number": 3, "instruction": "Fold in spinach leaves until just wilted, season with lemon juice, and serve hot.", "timer_seconds": 180},
            ],
        }

    def generate_structured(
        self,
        prompt: str,
        schema_cls: Type[BaseModel],
        image_bytes: Optional[bytes] = None,
        mime_type: str = "image/jpeg",
    ) -> BaseModel:
        safe_prompt = anonymize_pii(prompt)
        session_settings = get_ai_session_settings()
        if session_settings:
            target = session_settings.vision if image_bytes else session_settings.chat
            return self._generate_for_provider(
                safe_prompt=safe_prompt,
                schema_cls=schema_cls,
                image_bytes=image_bytes,
                mime_type=mime_type,
                target=target.model_dump(),
                api_keys={},
            )

        config = ai_settings_store.get_config()
        target = config.get("vision" if image_bytes else "chat")
        if isinstance(target, dict):
            return self._generate_for_provider(
                safe_prompt=safe_prompt,
                schema_cls=schema_cls,
                image_bytes=image_bytes,
                mime_type=mime_type,
                target=target,
                api_keys=config.get("api_keys", {}),
            )

        if not self._client:
            fallback_dict = sanitize_output_payload(self._fallback_payload(schema_cls))
            return schema_cls.model_validate(fallback_dict)

        contents: list[Any] = []
        if image_bytes:
            contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime_type))
        contents.append(safe_prompt)

        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=schema_cls,
            temperature=0.2,
        )

        last_error: Optional[Exception] = None
        for model_name in [self.settings.gemini_model, self.settings.fallback_model]:
            try:
                response = self._client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=config,
                )
                raw_text = (response.text or "").strip()
                parsed_json = sanitize_output_payload(json.loads(raw_text))
                return schema_cls.model_validate(parsed_json)
            except Exception as exc:
                last_error = exc
                continue

        raise RuntimeError(f"AI inference unavailable: {type(last_error).__name__}")

    def _generate_for_provider(
        self,
        safe_prompt: str,
        schema_cls: Type[BaseModel],
        image_bytes: Optional[bytes],
        mime_type: str,
        target: Dict[str, Any],
        api_keys: Any,
    ) -> BaseModel:
        provider = target.get("provider")
        model_name = target.get("model")
        if provider not in {"openrouter", "openai", "anthropic", "gemini", "xai"} or not isinstance(model_name, str):
            raise RuntimeError("Configured AI provider or model is invalid.")

        api_key = target.get("api_key") if "api_key" in target else None
        if "api_key" not in target:
            api_key = api_keys.get(provider) if isinstance(api_keys, dict) else None
        if provider == "gemini":
            api_key = api_key or self.settings.gemini_api_key
        if not isinstance(api_key, str) or not api_key:
            raise RuntimeError(f"No API key is configured for {provider}.")

        if provider == "gemini":
            return self._generate_with_gemini(
                safe_prompt, schema_cls, image_bytes, mime_type, api_key, model_name
            )

        schema_json = json.dumps(schema_cls.model_json_schema(), separators=(",", ":"))
        system_prompt = (
            "Return only a valid JSON object matching this JSON schema. "
            f"Do not include markdown or extra text. Schema: {schema_json}"
        )
        if provider == "anthropic":
            response_text = self._request_anthropic(
                api_key, model_name, system_prompt, safe_prompt, image_bytes, mime_type
            )
        else:
            response_text = self._request_openai_compatible(
                provider, api_key, model_name, system_prompt, safe_prompt, image_bytes, mime_type
            )

        try:
            parsed_json = json.loads(response_text)
        except json.JSONDecodeError as exc:
            raise RuntimeError(f"{provider} returned invalid JSON.") from exc
        return schema_cls.model_validate(sanitize_output_payload(parsed_json))

    def _request_openai_compatible(
        self,
        provider: str,
        api_key: str,
        model_name: str,
        system_prompt: str,
        user_prompt: str,
        image_bytes: Optional[bytes],
        mime_type: str,
    ) -> str:
        endpoint = {
            "openrouter": "https://openrouter.ai/api/v1/chat/completions",
            "openai": "https://api.openai.com/v1/chat/completions",
            "xai": "https://api.x.ai/v1/chat/completions",
        }[provider]
        user_content: Any = user_prompt
        if image_bytes:
            data_url = f"data:{mime_type};base64,{base64.b64encode(image_bytes).decode('ascii')}"
            user_content = [
                {"type": "text", "text": user_prompt},
                {"type": "image_url", "image_url": {"url": data_url}},
            ]
        try:
            response = httpx.post(
                endpoint,
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model_name,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.2,
                },
                timeout=60.0,
            )
        except httpx.HTTPError as exc:
            raise RuntimeError(f"{provider} request failed ({type(exc).__name__}).") from exc
        if response.is_error:
            raise RuntimeError(f"{provider} request failed with status {response.status_code}.")
        try:
            return response.json()["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError(f"{provider} returned an unexpected response.") from exc

    def _request_anthropic(
        self,
        api_key: str,
        model_name: str,
        system_prompt: str,
        user_prompt: str,
        image_bytes: Optional[bytes],
        mime_type: str,
    ) -> str:
        content: list[dict[str, Any]] = [{"type": "text", "text": user_prompt}]
        if image_bytes:
            content.append(
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": mime_type,
                        "data": base64.b64encode(image_bytes).decode("ascii"),
                    },
                }
            )
        try:
            response = httpx.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": model_name,
                    "max_tokens": 2048,
                    "system": system_prompt,
                    "messages": [{"role": "user", "content": content}],
                    "temperature": 0.2,
                },
                timeout=60.0,
            )
        except httpx.HTTPError as exc:
            raise RuntimeError(f"anthropic request failed ({type(exc).__name__}).") from exc
        if response.is_error:
            raise RuntimeError(f"anthropic request failed with status {response.status_code}.")
        try:
            blocks = response.json()["content"]
            return "\n".join(block["text"] for block in blocks if block.get("type") == "text")
        except (KeyError, TypeError) as exc:
            raise RuntimeError("anthropic returned an unexpected response.") from exc

    def _generate_with_gemini(
        self,
        prompt: str,
        schema_cls: Type[BaseModel],
        image_bytes: Optional[bytes],
        mime_type: str,
        api_key: str,
        model_name: str,
    ) -> BaseModel:
        client = genai.Client(api_key=api_key)
        contents: list[Any] = []
        if image_bytes:
            contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime_type))
        contents.append(prompt)
        response = client.models.generate_content(
            model=model_name,
            contents=contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=schema_cls,
                temperature=0.2,
            ),
        )
        try:
            parsed_json = sanitize_output_payload(json.loads((response.text or "").strip()))
        except json.JSONDecodeError as exc:
            raise RuntimeError("Gemini returned invalid JSON.") from exc
        return schema_cls.model_validate(parsed_json)
