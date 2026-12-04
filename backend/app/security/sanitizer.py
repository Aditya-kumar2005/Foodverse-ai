import html
import re
from typing import Any

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}\b")
GPS_RE = re.compile(r"[-+]?\d{1,2}\.\d{4,}\s*,\s*[-+]?\d{1,3}\.\d{4,}")
SCRIPT_TAG_RE = re.compile(r"<\s*/?\s*script[^>]*>", re.IGNORECASE)


def anonymize_pii(text: str) -> str:
    cleaned = EMAIL_RE.sub("[REDACTED_EMAIL]", text)
    cleaned = GPS_RE.sub("[REDACTED_LOCATION]", cleaned)
    cleaned = PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
    return cleaned.strip()


def verify_image_magic_bytes(raw_bytes: bytes) -> bool:
    if len(raw_bytes) < 12:
        return False
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return True
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return True
    return False


def sanitize_text(value: str) -> str:
    no_script = SCRIPT_TAG_RE.sub("", value)
    return html.escape(no_script, quote=False)


def sanitize_output_payload(payload: Any) -> Any:
    if isinstance(payload, str):
        return sanitize_text(payload)
    if isinstance(payload, list):
        return [sanitize_output_payload(item) for item in payload]
    if isinstance(payload, dict):
        return {str(k): sanitize_output_payload(v) for k, v in payload.items()}
    return payload
