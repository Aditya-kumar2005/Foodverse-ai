from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional
from supabase import Client, create_client
from app.config import get_settings


class SupabaseStore:
    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: Optional[Client] = None
        self._memory_meals: List[Dict[str, Any]] = []
        self._memory_pantry: List[Dict[str, Any]] = []
        self._memory_recipes: List[Dict[str, Any]] = []
        self._memory_cache: Dict[str, Dict[str, Any]] = {}
        self._memory_consent: Dict[str, bool] = {}
        self._memory_consent_audit: List[Dict[str, Any]] = []

        if self.settings.supabase_url and self.settings.supabase_key:
            self._client = create_client(self.settings.supabase_url, self.settings.supabase_key)

    def record_consent(self, user_id: str, granted: bool, notice_version: str = "v1.0") -> Dict[str, Any]:
        now_iso = datetime.now(timezone.utc).isoformat()
        audit_row = {
            "user_id": user_id,
            "notice_version": notice_version,
            "purpose": "health_and_dietary_ai_processing",
            "granted": granted,
            "recorded_at": now_iso,
        }
        if self._client:
            self._client.table("consent_records").insert(audit_row).execute()
            self._client.table("profiles").upsert(
                {
                    "id": user_id,
                    "dpdp_consent_given": granted,
                    "dpdp_notice_version": notice_version,
                    "consented_at": now_iso if granted else None,
                }
            ).execute()
            return audit_row

        self._memory_consent[user_id] = granted
        self._memory_consent_audit.append(audit_row)
        return audit_row

    def has_consent(self, user_id: str) -> bool:
        if self._client:
            res = self._client.table("profiles").select("dpdp_consent_given").eq("id", user_id).execute()
            if res.data:
                return bool(res.data[0].get("dpdp_consent_given"))
            return False
        return bool(self._memory_consent.get(user_id, False))

    def erase_user_data(self, user_id: str) -> Dict[str, Any]:
        if self._client:
            self._client.table("meal_logs").delete().eq("user_id", user_id).execute()
            self._client.table("pantry_items").delete().eq("user_id", user_id).execute()
            self._client.table("saved_recipes").delete().eq("user_id", user_id).execute()
            self._client.table("profiles").delete().eq("id", user_id).execute()
            return {"user_id": user_id, "erased": True}

        self._memory_meals = [m for m in self._memory_meals if m.get("user_id") != user_id]
        self._memory_pantry = [p for p in self._memory_pantry if p.get("user_id") != user_id]
        self._memory_recipes = [r for r in self._memory_recipes if r.get("user_id") != user_id]
        self._memory_consent.pop(user_id, None)
        return {"user_id": user_id, "erased": True}

    def get_cached_scan(self, image_hash: str) -> Optional[Dict[str, Any]]:
        if self._client:
            res = self._client.table("scan_cache").select("response_json").eq("image_hash", image_hash).execute()
            if res.data:
                return res.data[0].get("response_json")
            return None
        return self._memory_cache.get(image_hash)

    def save_cached_scan(self, image_hash: str, scan_mode: str, payload: Dict[str, Any]) -> None:
        if self._client:
            self._client.table("scan_cache").upsert(
                {"image_hash": image_hash, "scan_mode": scan_mode, "response_json": payload}
            ).execute()
            return
        self._memory_cache[image_hash] = payload

    def log_meal(self, user_id: str, scan_mode: str, payload: Dict[str, Any]) -> str:
        record = {
            "user_id": user_id,
            "scan_mode": scan_mode,
            "meal_title": payload.get("meal_title") or payload.get("item_name") or payload.get("product_name") or "Food Scan",
            "total_calories": int(payload.get("total_calories") or payload.get("serving_calories") or 0),
            "protein_g": float(payload.get("protein_g") or 0.0),
            "carbs_g": float(payload.get("carbs_g") or 0.0),
            "fat_g": float(payload.get("fat_g") or 0.0),
            "freshness_score": payload.get("freshness_score"),
            "hygiene_grade": payload.get("hygiene_grade"),
            "items_json": payload.get("items") or [],
            "logged_at": datetime.now(timezone.utc).isoformat(),
        }
        if self._client:
            res = self._client.table("meal_logs").insert(record).execute()
            if res.data:
                return str(res.data[0].get("id", "saved"))
        record_id = f"meal-{len(self._memory_meals) + 1}"
        record["id"] = record_id
        self._memory_meals.insert(0, record)
        return record_id

    def list_meals(self, user_id: str) -> List[Dict[str, Any]]:
        if self._client:
            res = (
                self._client.table("meal_logs")
                .select("*")
                .eq("user_id", user_id)
                .order("logged_at", desc=True)
                .limit(30)
                .execute()
            )
            return list(res.data or [])
        return [m for m in self._memory_meals if m.get("user_id") == user_id]

    def add_pantry_item(
        self,
        user_id: str,
        item_name: str,
        quantity_label: str = "1 unit",
        freshness_score: int = 95,
        expires_on: Optional[date] = None,
        storage_tip: Optional[str] = None,
    ) -> Dict[str, Any]:
        row = {
            "user_id": user_id,
            "item_name": item_name,
            "quantity_label": quantity_label,
            "freshness_score": freshness_score,
            "expires_on": expires_on.isoformat() if expires_on else None,
            "storage_tip": storage_tip or "Keep fresh and check before use.",
            "is_consumed": False,
        }
        if self._client:
            res = self._client.table("pantry_items").insert(row).execute()
            if res.data:
                return res.data[0]
        row["id"] = f"pantry-{len(self._memory_pantry) + 1}"
        self._memory_pantry.append(row)
        return row

    def list_pantry_items(self, user_id: str) -> List[Dict[str, Any]]:
        if self._client:
            res = (
                self._client.table("pantry_items")
                .select("*")
                .eq("user_id", user_id)
                .eq("is_consumed", False)
                .order("expires_on", desc=False)
                .execute()
            )
            return list(res.data or [])
        return [p for p in self._memory_pantry if p.get("user_id") == user_id and not p.get("is_consumed")]

    def save_recipe(self, user_id: str, recipe_dict: Dict[str, Any]) -> Dict[str, Any]:
        row = {
            "user_id": user_id,
            "title": recipe_dict.get("title", "Chef Special"),
            "prep_minutes": int(recipe_dict.get("prep_minutes", 15)),
            "calories_per_serving": int(recipe_dict.get("calories_per_serving", 350)),
            "ingredients_json": recipe_dict.get("ingredients", []),
            "steps_json": recipe_dict.get("steps", []),
        }
        if self._client:
            res = self._client.table("saved_recipes").insert(row).execute()
            if res.data:
                return res.data[0]
        row["id"] = f"recipe-{len(self._memory_recipes) + 1}"
        self._memory_recipes.insert(0, row)
        return row

    def list_recipes(self, user_id: str) -> List[Dict[str, Any]]:
        if self._client:
            res = (
                self._client.table("saved_recipes")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .limit(20)
                .execute()
            )
            return list(res.data or [])
        return [r for r in self._memory_recipes if r.get("user_id") == user_id]
