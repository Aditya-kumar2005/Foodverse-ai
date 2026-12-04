from typing import List, Optional
from app.schemas.inspection import FreshnessScanResponse, HygieneScanResponse, LabelScanResponse
from app.security.allergen_guard import MEDICAL_ALLERGY_DISCLAIMER, evaluate_allergens
from app.services.llm_client import LLMClient


class VisionAgent:
    def __init__(self, llm: Optional[LLMClient] = None) -> None:
        self.llm = llm or LLMClient()

    def analyze_freshness(self, image_bytes: bytes) -> FreshnessScanResponse:
        prompt = (
            "Inspect this food or produce image carefully. Identify the item name, estimate a freshness_score "
            "from 0 to 100, estimate remaining shelf life in days, list visible spoilage signs (mold, bruising, "
            "browning, wilting), and provide a concise storage_tip."
        )
        return self.llm.generate_structured(prompt=prompt, schema_cls=FreshnessScanResponse, image_bytes=image_bytes)

    def analyze_hygiene(self, image_bytes: bytes) -> HygieneScanResponse:
        prompt = (
            "Audit this food preparation or kitchen scene for hygiene. Assign a hygiene_grade ('A' through 'F'), "
            "a hygiene_score (0-100), list any cross-contamination or cleanliness hazards_detected, and give "
            "concise action_steps."
        )
        return self.llm.generate_structured(prompt=prompt, schema_cls=HygieneScanResponse, image_bytes=image_bytes)

    def analyze_label(self, image_bytes: bytes, user_allergies: Optional[List[str]] = None) -> LabelScanResponse:
        prompt = (
            "Read the packaged food nutrition or ingredient label in this image. Extract product_name, "
            "serving_calories, sugar_level ('low', 'moderate', or 'high'), sodium_level ('low', 'moderate', or 'high'), "
            "allergen_alerts, and a concise key_ingredients_summary."
        )
        result: LabelScanResponse = self.llm.generate_structured(
            prompt=prompt, schema_cls=LabelScanResponse, image_bytes=image_bytes
        )
        guard_alerts = evaluate_allergens(
            [result.product_name, result.key_ingredients_summary, *result.allergen_alerts],
            user_allergies or [],
        )
        result.allergen_alerts = list(dict.fromkeys([*result.allergen_alerts, *guard_alerts]))
        result.safety_disclaimer = MEDICAL_ALLERGY_DISCLAIMER
        return result
