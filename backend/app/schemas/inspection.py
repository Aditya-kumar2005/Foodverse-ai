from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class FreshnessScanResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    item_name: str = Field(..., max_length=120)
    freshness_score: int = Field(..., ge=0, le=100)
    estimated_shelf_life_days: int = Field(default=1, ge=0, le=365)
    spoilage_signs: List[str] = Field(default_factory=list)
    storage_tip: str = Field(default="Store in a cool, dry place.")
    safety_disclaimer: str = Field(
        default="Visual AI estimate only; discard food showing mold, foul odor, or suspected spoilage."
    )
    cached: bool = Field(default=False)


class HygieneScanResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    hygiene_grade: str = Field(..., pattern="^[A-F]$")
    hygiene_score: int = Field(..., ge=0, le=100)
    hazards_detected: List[str] = Field(default_factory=list)
    action_steps: List[str] = Field(default_factory=list)
    safety_disclaimer: str = Field(
        default="Visual inspection does not detect invisible pathogens or bacteria."
    )
    cached: bool = Field(default=False)


class LabelScanResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    product_name: str = Field(default="Packaged Food Item", max_length=160)
    serving_calories: Optional[int] = Field(default=None, ge=0)
    sugar_level: str = Field(default="moderate")
    sodium_level: str = Field(default="moderate")
    allergen_alerts: List[str] = Field(default_factory=list)
    key_ingredients_summary: str = Field(default="")
    safety_disclaimer: str = Field(
        default="OCR label extraction may miss fine print; always verify physical package allergen declarations."
    )
    cached: bool = Field(default=False)
