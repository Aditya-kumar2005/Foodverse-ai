from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "FoodVerse AI"
    environment: str = "development"
    gemini_model: str = "gemini-2.5-flash"
    fallback_model: str = "gemini-2.5-flash-lite"

    gemini_api_key: str = ""
    ai_settings_admin_token: str = ""
    ai_settings_encryption_key: str = ""
    supabase_url: str = ""
    supabase_key: str = ""
    jwt_secret: str = "change-this-dev-secret-in-production-32bytes"
    jwt_algorithm: str = "HS256"
    require_auth: bool = False
    require_dpdp_consent: bool = True
    default_user_id: str = "00000000-0000-0000-0000-000000000001"

    allowed_origins: str = (
        "http://localhost:3000,"
        "http://127.0.0.1:3000,"
        "https://foodverse-ai-healthbenefit.vercel.app"
    )
    max_upload_mb: int = 5
    daily_scan_limit: int = 20
    rate_limit_per_minute: int = 10

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    def parsed_origins(self) -> List[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
