from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from app.agents.memory_agent import MemoryAgent
from app.security.auth import get_current_user_id

router = APIRouter(prefix="/api/privacy", tags=["DPDP Consent & Data Rights"])
memory = MemoryAgent()


class ConsentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    granted: bool
    notice_version: str = Field(default="v1.0", max_length=20)


@router.get("/consent")
def get_consent_status(user_id: str = Depends(get_current_user_id)) -> dict:
    return {
        "consent_given": memory.store.has_consent(user_id),
        "notice_version": "v1.0",
        "purpose": "Store meal logs, allergy preferences, pantry items, and recipes for your personal dashboard.",
    }


@router.post("/consent")
def update_consent(
    req: ConsentRequest,
    user_id: str = Depends(get_current_user_id),
) -> dict:
    record = memory.store.record_consent(user_id=user_id, granted=req.granted, notice_version=req.notice_version)
    return {"consent_given": req.granted, "record": record}


@router.delete("/erase")
def erase_my_data(user_id: str = Depends(get_current_user_id)) -> dict:
    return memory.store.erase_user_data(user_id)
