import json
from typing import Any, Dict, Optional, Type
from google import genai
from google.genai import types
from pydantic import BaseModel
from app.config import get_settings
from app.security.sanitizer import anonymize_pii, sanitize_output_payload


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
