from copy import deepcopy
import json
from threading import Lock
from typing import Any, Dict, Optional

from cryptography.fernet import Fernet, InvalidToken
from supabase import Client, create_client

from app.config import get_settings


class AISettingsStore:
    def __init__(self) -> None:
        settings = get_settings()
        self._settings = settings
        self._client: Optional[Client] = None
        self._memory_config: Dict[str, Any] = {}
        self._lock = Lock()

        if settings.supabase_url and settings.supabase_key:
            self._client = create_client(settings.supabase_url, settings.supabase_key)

    @property
    def persistent(self) -> bool:
        return self._client is not None

    def _cipher(self) -> Fernet:
        key = self._settings.ai_settings_encryption_key
        if not key:
            raise RuntimeError("AI_SETTINGS_ENCRYPTION_KEY is required to persist AI provider keys.")
        try:
            return Fernet(key.encode("ascii"))
        except (ValueError, UnicodeEncodeError) as exc:
            raise RuntimeError("AI_SETTINGS_ENCRYPTION_KEY must be a valid Fernet key.") from exc

    def get_config(self) -> Dict[str, Any]:
        with self._lock:
            if not self._client:
                return deepcopy(self._memory_config)

            result = (
                self._client.table("ai_provider_settings")
                .select("encrypted_config")
                .eq("id", "singleton")
                .limit(1)
                .execute()
            )
            if not result.data:
                return {}

            encrypted = result.data[0].get("encrypted_config")
            try:
                plaintext = self._cipher().decrypt(str(encrypted).encode("ascii"))
                config = json.loads(plaintext.decode("utf-8"))
            except (InvalidToken, UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                raise RuntimeError("Stored AI provider settings could not be decrypted.") from exc
            if not isinstance(config, dict):
                raise RuntimeError("Stored AI provider settings have an invalid format.")
            return config

    def save_config(self, config: Dict[str, Any]) -> None:
        with self._lock:
            if not self._client:
                self._memory_config = deepcopy(config)
                return

            encrypted = self._cipher().encrypt(
                json.dumps(config, separators=(",", ":"), ensure_ascii=True).encode("utf-8")
            )
            self._client.table("ai_provider_settings").upsert(
                {"id": "singleton", "encrypted_config": encrypted.decode("ascii")}
            ).execute()


ai_settings_store = AISettingsStore()
