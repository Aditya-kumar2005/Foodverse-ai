from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from app.agents.memory_agent import MemoryAgent
from app.config import get_settings
from app.security.auth import get_current_user_id
from app.security.sanitizer import sanitize_text

router = APIRouter(prefix="/api/pantry", tags=["Pantry & Expiry"])
memory = MemoryAgent()
settings = get_settings()


class PantryCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    item_name: str = Field(..., min_length=1, max_length=100)
    quantity_label: str = Field(default="1 unit", max_length=50)
    freshness_score: int = Field(default=95, ge=0, le=100)
    expires_on: Optional[date] = Field(default=None)
    storage_tip: Optional[str] = Field(default=None, max_length=240)


@router.get("")
def list_pantry(user_id: str = Depends(get_current_user_id)) -> dict:
    items = memory.get_pantry(user_id)
    return {"items": items}


@router.post("")
def create_pantry_item(
    req: PantryCreateRequest,
    user_id: str = Depends(get_current_user_id),
) -> dict:
    if settings.require_dpdp_consent and not memory.store.has_consent(user_id):
        raise HTTPException(
            status_code=403,
            detail="Please grant storage consent in Privacy Settings above before saving pantry items.",
        )

    created = memory.store.add_pantry_item(
        user_id=user_id,
        item_name=sanitize_text(req.item_name),
        quantity_label=sanitize_text(req.quantity_label),
        freshness_score=req.freshness_score,
        expires_on=req.expires_on,
        storage_tip=sanitize_text(req.storage_tip) if req.storage_tip else None,
    )
    return {"item": created}
