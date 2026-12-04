from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from app.agents.supervisor_agent import SupervisorAgent
from app.config import get_settings
from app.schemas.nutrition import VoiceLogRequest
from app.security.auth import get_current_user_id
from app.security.rate_limiter import rate_limiter
from app.security.sanitizer import verify_image_magic_bytes

router = APIRouter(prefix="/api/scan", tags=["Multimodal Scan"])
supervisor = SupervisorAgent()
settings = get_settings()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}


@router.post("/image")
async def scan_food_image(
    file: UploadFile = File(...),
    mode: str = Form(default="nutrition"),
    allergies: str = Form(default=""),
    user_id: str = Depends(get_current_user_id),
) -> dict:
    rate_limiter.check_and_consume(user_id, consume_daily_scan=True)

    valid_modes = {"nutrition", "freshness", "hygiene", "label"}
    if mode not in valid_modes:
        raise HTTPException(status_code=400, detail=f"Invalid mode '{mode}'. Choose from {sorted(valid_modes)}.")

    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported image format. Upload JPEG, PNG, or WebP.")

    raw_bytes = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if not raw_bytes or len(raw_bytes) > max_bytes:
        raise HTTPException(status_code=400, detail=f"Image must be between 1 byte and {settings.max_upload_mb} MB.")

    if not verify_image_magic_bytes(raw_bytes):
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file signature.")

    allergy_list = [a.strip() for a in allergies.split(",") if a.strip()]
    has_consent = supervisor.memory.store.has_consent(user_id)

    try:
        result, media_meta = supervisor.process_image_scan(
            user_id=user_id,
            scan_mode=mode,
            raw_bytes=raw_bytes,
            user_allergies=allergy_list,
            persist_log=has_consent or not settings.require_dpdp_consent,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to complete image scan safely.") from exc

    return {
        "mode": mode,
        "persisted": bool(has_consent or not settings.require_dpdp_consent),
        "media": media_meta,
        "result": result,
    }


@router.post("/voice")
def scan_voice_transcript(
    req: VoiceLogRequest,
    user_id: str = Depends(get_current_user_id),
) -> dict:
    rate_limiter.check_and_consume(user_id, consume_daily_scan=True)
    has_consent = supervisor.memory.store.has_consent(user_id)
    result = supervisor.process_voice_log(
        user_id=user_id,
        transcript=req.transcript,
        user_allergies=req.allergies,
        persist_log=has_consent or not settings.require_dpdp_consent,
    )
    return {
        "mode": "voice",
        "persisted": bool(has_consent or not settings.require_dpdp_consent),
        "result": result,
    }


@router.get("/history")
def get_scan_history(user_id: str = Depends(get_current_user_id)) -> dict:
    meals = supervisor.memory.get_recent_meals(user_id)
    return {"meals": meals}
