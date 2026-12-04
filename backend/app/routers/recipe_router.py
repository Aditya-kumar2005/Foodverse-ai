from fastapi import APIRouter, Depends, HTTPException
from app.agents.supervisor_agent import SupervisorAgent
from app.config import get_settings
from app.schemas.recipe import RecipeGenerateRequest
from app.security.auth import get_current_user_id
from app.security.rate_limiter import rate_limiter

router = APIRouter(prefix="/api/recipes", tags=["AI Chef & Cook Mode"])
supervisor = SupervisorAgent()
settings = get_settings()


@router.post("/generate")
def generate_recipe(
    req: RecipeGenerateRequest,
    user_id: str = Depends(get_current_user_id),
) -> dict:
    rate_limiter.check_and_consume(user_id, consume_daily_scan=True)
    has_consent = supervisor.memory.store.has_consent(user_id)

    try:
        recipe = supervisor.generate_and_save_recipe(
            user_id=user_id,
            req=req,
            persist_recipe=has_consent or not settings.require_dpdp_consent,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to generate recipe safely.") from exc
    return {"persisted": bool(has_consent or not settings.require_dpdp_consent), "recipe": recipe}


@router.get("")
def list_saved_recipes(user_id: str = Depends(get_current_user_id)) -> dict:
    recipes = supervisor.memory.get_recipes(user_id)
    return {"recipes": recipes}
