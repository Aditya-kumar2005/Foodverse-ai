from typing import Dict, List, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


ProviderName = Literal["openrouter", "openai", "anthropic", "gemini", "xai"]


class ModelTarget(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: ProviderName
    model: str = Field(min_length=1, max_length=200)


class AISessionModelTarget(ModelTarget):
    api_key: str = Field(min_length=1, max_length=500)


class AISessionSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vision: AISessionModelTarget
    chat: AISessionModelTarget


class AISettingsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vision: ModelTarget
    chat: ModelTarget
    api_keys: Dict[str, str] = Field(default_factory=dict)
    clear_api_keys: List[ProviderName] = Field(default_factory=list)

    @field_validator("api_keys")
    @classmethod
    def validate_provider_keys(cls, value: Dict[str, str]) -> Dict[str, str]:
        supported = {"openrouter", "openai", "anthropic", "gemini", "xai"}
        if not set(value).issubset(supported):
            raise ValueError("Unsupported AI provider.")
        if any(len(api_key) > 500 for api_key in value.values()):
            raise ValueError("API keys must be 500 characters or fewer.")
        return value


class AIModelCatalogRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: ProviderName
    purpose: Literal["vision", "chat"]
    api_key: str = Field(default="", max_length=500)
