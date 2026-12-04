from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class RecipeIngredient(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., max_length=120)
    quantity: str = Field(default="as needed", max_length=80)
    from_pantry: bool = Field(default=False)


class RecipeStep(BaseModel):
    model_config = ConfigDict(extra="ignore")

    step_number: int = Field(..., ge=1)
    instruction: str = Field(..., max_length=600)
    timer_seconds: Optional[int] = Field(default=None, ge=1)


class RecipePlan(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str = Field(..., max_length=160)
    prep_minutes: int = Field(default=15, ge=1)
    calories_per_serving: int = Field(default=350, ge=0)
    ingredients: List[RecipeIngredient] = Field(default_factory=list)
    steps: List[RecipeStep] = Field(default_factory=list)
    allergen_warnings: List[str] = Field(default_factory=list)
    safety_disclaimer: str = Field(
        default="Verify all ingredients and sauces against severe food allergies before cooking."
    )


class RecipeGenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ingredients: List[str] = Field(default_factory=list, max_length=30)
    dietary_type: str = Field(default="vegetarian", max_length=40)
    allergies: List[str] = Field(default_factory=list, max_length=20)
    max_minutes: int = Field(default=25, ge=5, le=180)
