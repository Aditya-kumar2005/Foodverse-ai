from typing import Any, Dict, List, Optional, Tuple
from app.agents.chef_agent import ChefAgent
from app.agents.memory_agent import MemoryAgent
from app.agents.nutrition_agent import NutritionAgent
from app.agents.vision_agent import VisionAgent
from app.schemas.recipe import RecipeGenerateRequest, RecipePlan
from app.middleware.ai_session_settings import get_ai_session_settings
from app.services.media_processor import compute_image_hash, preprocess_image


class SupervisorAgent:
    def __init__(self) -> None:
        self.memory = MemoryAgent()
        self.vision = VisionAgent()
        self.nutrition = NutritionAgent()
        self.chef = ChefAgent()

    def process_image_scan(
        self,
        user_id: str,
        scan_mode: str,
        raw_bytes: bytes,
        user_allergies: Optional[List[str]] = None,
        persist_log: bool = True,
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        processed_bytes, media_meta = preprocess_image(raw_bytes)
        image_hash = compute_image_hash(processed_bytes)
        use_session_settings = get_ai_session_settings() is not None

        if not use_session_settings:
            cached = self.memory.get_cached_result(image_hash)
            if cached:
                cached["cached"] = True
                return cached, media_meta

        if scan_mode == "freshness":
            result_model = self.vision.analyze_freshness(processed_bytes)
        elif scan_mode == "hygiene":
            result_model = self.vision.analyze_hygiene(processed_bytes)
        elif scan_mode == "label":
            result_model = self.vision.analyze_label(processed_bytes, user_allergies=user_allergies)
        else:
            result_model = self.nutrition.analyze_meal_image(processed_bytes, user_allergies=user_allergies)

        result_dict = result_model.model_dump()
        result_dict["cached"] = False
        if not use_session_settings:
            self.memory.cache_result(image_hash, scan_mode, result_dict)

        if persist_log:
            log_id = self.memory.record_meal(user_id, scan_mode, result_dict)
            if "log_id" in result_dict:
                result_dict["log_id"] = log_id

        return result_dict, media_meta

    def process_voice_log(
        self,
        user_id: str,
        transcript: str,
        user_allergies: Optional[List[str]] = None,
        persist_log: bool = True,
    ) -> Dict[str, Any]:
        model = self.nutrition.analyze_voice_transcript(transcript, user_allergies=user_allergies)
        data = model.model_dump()
        data["cached"] = False
        if persist_log:
            log_id = self.memory.record_meal(user_id, "voice", data)
            data["log_id"] = log_id
        return data

    def generate_and_save_recipe(
        self, user_id: str, req: RecipeGenerateRequest, persist_recipe: bool = True
    ) -> Dict[str, Any]:
        pantry_rows = self.memory.get_pantry(user_id)
        pantry_names = [row.get("item_name", "") for row in pantry_rows if row.get("item_name")]
        plan: RecipePlan = self.chef.create_recipe(req, pantry_names=pantry_names)
        recipe_dict = plan.model_dump()
        if persist_recipe:
            saved = self.memory.store_recipe(user_id, recipe_dict)
            if "id" in saved:
                recipe_dict["id"] = saved["id"]
        return recipe_dict
