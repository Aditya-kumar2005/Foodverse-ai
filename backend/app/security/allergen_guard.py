from typing import Dict, Iterable, List

ALLERGEN_SYNONYMS: Dict[str, List[str]] = {
    "peanut": ["peanut", "peanuts", "groundnut", "groundnuts", "arachis", "moongphali", "singdana"],
    "tree_nut": ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "badam", "kaju"],
    "milk": ["milk", "dairy", "paneer", "cheese", "butter", "ghee", "curd", "yogurt", "whey", "casein", "cream"],
    "gluten": ["wheat", "gluten", "maida", "atta", "roti", "naan", "barley", "rye", "semolina", "sooji", "bread"],
    "soy": ["soy", "soya", "soybean", "tofu", "edamame", "tamari", "soy lecithin"],
    "egg": ["egg", "eggs", "albumin", "mayonnaise", "meringue"],
    "sesame": ["sesame", "til", "tahini"],
    "shellfish": ["shrimp", "prawn", "crab", "lobster", "shellfish", "clam", "mussel"],
}

MEDICAL_ALLERGY_DISCLAIMER = (
    "ALLERGY SAFETY WARNING: Automated AI vision and text checks cannot guarantee trace-allergen absence "
    "or cross-contact safety. Always inspect physical packaging and verify ingredients directly for severe allergies."
)


def evaluate_allergens(texts: Iterable[str], user_allergies: Iterable[str]) -> List[str]:
    combined_corpus = " ".join(t.lower() for t in texts if t)
    alerts: List[str] = []

    for allergy in user_allergies:
        key = allergy.strip().lower()
        if not key:
            continue
        terms = ALLERGEN_SYNONYMS.get(key, [key])
        matched_terms = [term for term in terms if term in combined_corpus]
        if matched_terms:
            alerts.append(
                f"CRITICAL ALLERGEN MATCH ({allergy}): Detected '{', '.join(matched_terms)}'. Verify before consuming."
            )

    return alerts
