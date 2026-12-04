from typing import Optional
import jwt
from fastapi import Header, HTTPException
from app.config import get_settings


def get_current_user_id(
    authorization: Optional[str] = Header(default=None),
    x_user_id: Optional[str] = Header(default=None),
) -> str:
    settings = get_settings()

    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(
                token,
                settings.jwt_secret,
                algorithms=[settings.jwt_algorithm],
                options={"require": ["sub", "exp"]},
            )
            subject = str(payload.get("sub", "")).strip()
            if not subject:
                raise HTTPException(status_code=401, detail="Invalid token subject.")
            return subject
        except jwt.PyJWTError as exc:
            raise HTTPException(status_code=401, detail="Invalid or expired authentication token.") from exc

    if settings.require_auth:
        raise HTTPException(status_code=401, detail="Authentication required.")

    if x_user_id and x_user_id.strip():
        return x_user_id.strip()
    return settings.default_user_id
