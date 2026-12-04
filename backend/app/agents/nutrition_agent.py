from typing import List, Optional
from app.schemas.nutrition import NutritionScanResponse
from app.security.allergen_guard import MEDICAL_ALLERGY_DISCLAIMER, evaluate_allergens
from app.services.llm_client import LLMClient


class NutritionAgent:
    def __init__(self, llm: Optional[LLMClient] = None) -> None:
        self.llm = llm or LLMClient()

    def _apply_allergen_guard(
        self, response: NutritionScanResponse, user_allergies: Optional[List[str]]
    ) -> NutritionScanResponse:
        texts = [response.meal_title, *[item.name for item in response.items], *response.dietary_notes]
        response.allergen_warnings = evaluate_allergens(texts, user_allergies or [])
        response.safety_disclaimer = MEDICAL_ALLERGY_DISCLAIMER
        return response

    def analyze_meal_image(
        self, image_bytes: bytes, user_allergies: Optional[List[str]] = None
    ) -> NutritionScanResponse:
        prompt = (
            "Identify every visible food item in this meal photo. Estimate realistic portion sizes, calories, "
            "protein_g, carbs_g, and fat_g for each item, compute total_calories and macro sums, provide a clear "
            "meal_title, and list concise dietary_notes."
        )
        result = self.llm.generate_structured(prompt=prompt, schema_cls=NutritionScanResponse, image_bytes=image_bytes)
        return self._apply_allergen_guard(result, user_allergies)

    def analyze_voice_transcript(
        self, transcript: str, user_allergies: Optional[List[str]] = None
    ) -> NutritionScanResponse:
        prompt = (
            f"Parse this meal log description into structured nutrition data: '{transcript}'. "
            "Estimate food items, portions, calories, protein_g, carbs_g, fat_g, meal_title, and dietary_notes."
        )
        result = self.llm.generate_structured(prompt=prompt, schema_cls=NutritionScanResponse, image_bytes=None)
        return self._apply_allergen_guard(result, user_allergies)
