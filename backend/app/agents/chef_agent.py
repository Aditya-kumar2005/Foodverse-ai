from typing import List, Optional
from app.schemas.recipe import RecipeGenerateRequest, RecipePlan
from app.security.allergen_guard import MEDICAL_ALLERGY_DISCLAIMER, evaluate_allergens
from app.services.llm_client import LLMClient


class ChefAgent:
    def __init__(self, llm: Optional[LLMClient] = None) -> None:
        self.llm = llm or LLMClient()

    def create_recipe(self, req: RecipeGenerateRequest, pantry_names: Optional[List[str]] = None) -> RecipePlan:
        merged_ingredients = list(dict.fromkeys((req.ingredients or []) + (pantry_names or [])))
        ingredient_text = ", ".join(merged_ingredients) if merged_ingredients else "basic pantry staples"
        allergies_text = ", ".join(req.allergies) if req.allergies else "none"

        prompt = (
            f"Create a practical recipe using available ingredients: {ingredient_text}. "
            f"Dietary preference: {req.dietary_type}. Strictly avoid allergens: {allergies_text}. "
            f"Keep total prep and cook time around {req.max_minutes} minutes or less. "
            "Mark from_pantry=true for ingredients matching the available list, and include clear numbered steps "
            "with optional timer_seconds for Cook Mode."
        )
        plan: RecipePlan = self.llm.generate_structured(prompt=prompt, schema_cls=RecipePlan, image_bytes=None)
        ingredient_names = [plan.title, *[ing.name for ing in plan.ingredients]]
        plan.allergen_warnings = evaluate_allergens(ingredient_names, req.allergies)
        plan.safety_disclaimer = MEDICAL_ALLERGY_DISCLAIMER
        return plan
