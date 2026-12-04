from typing import Any, Dict, List, Optional
from app.services.supabase_client import SupabaseStore


class MemoryAgent:
    def __init__(self, store: Optional[SupabaseStore] = None) -> None:
        self.store = store or SupabaseStore()

    def get_cached_result(self, image_hash: str) -> Optional[Dict[str, Any]]:
        return self.store.get_cached_scan(image_hash)

    def cache_result(self, image_hash: str, scan_mode: str, result: Dict[str, Any]) -> None:
        self.store.save_cached_scan(image_hash, scan_mode, result)

    def record_meal(self, user_id: str, scan_mode: str, payload: Dict[str, Any]) -> str:
        return self.store.log_meal(user_id, scan_mode, payload)

    def get_recent_meals(self, user_id: str) -> List[Dict[str, Any]]:
        return self.store.list_meals(user_id)

    def get_pantry(self, user_id: str) -> List[Dict[str, Any]]:
        return self.store.list_pantry_items(user_id)

    def store_recipe(self, user_id: str, recipe_dict: Dict[str, Any]) -> Dict[str, Any]:
        return self.store.save_recipe(user_id, recipe_dict)

    def get_recipes(self, user_id: str) -> List[Dict[str, Any]]:
        return self.store.list_recipes(user_id)
