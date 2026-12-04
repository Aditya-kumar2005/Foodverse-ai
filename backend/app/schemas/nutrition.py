from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class DetectedFoodItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., max_length=120)
    portion_estimate: str = Field(default="1 serving", max_length=80)
    calories: int = Field(default=0, ge=0, le=10000)
    protein_g: float = Field(default=0.0, ge=0.0, le=1000.0)
    carbs_g: float = Field(default=0.0, ge=0.0, le=1000.0)
    fat_g: float = Field(default=0.0, ge=0.0, le=1000.0)


class NutritionScanResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    meal_title: str = Field(..., max_length=160)
    total_calories: int = Field(default=0, ge=0, le=20000)
    protein_g: float = Field(default=0.0, ge=0.0)
    carbs_g: float = Field(default=0.0, ge=0.0)
    fat_g: float = Field(default=0.0, ge=0.0)
    items: List[DetectedFoodItem] = Field(default_factory=list)
    dietary_notes: List[str] = Field(default_factory=list)
    allergen_warnings: List[str] = Field(default_factory=list)
    safety_disclaimer: str = Field(
        default="AI nutrition and allergen estimates are informational only; verify ingredients for severe allergies."
    )
    cached: bool = Field(default=False)
    log_id: Optional[str] = Field(default=None)


class VoiceLogRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    transcript: str = Field(..., min_length=2, max_length=500)
    allergies: List[str] = Field(default_factory=list, max_length=20)
