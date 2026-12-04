const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface MealRecord {
  id?: string;
  meal_title: string;
  scan_mode: string;
  total_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  logged_at?: string;
}

export interface PantryItem {
  id?: string;
  item_name: string;
  quantity_label: string;
  freshness_score: number;
  expires_on?: string;
}

export interface Recipe {
  title: string;
  prep_minutes: number;
  calories_per_serving: number;
  ingredients?: { name: string; quantity: string; from_pantry?: boolean }[];
  steps?: { step_number: number; instruction: string; timer_seconds?: number | null }[];
  allergen_warnings?: string[];
  safety_disclaimer?: string;
}

export interface ScanResponse {
  mode?: string;
  persisted?: boolean;
  result?: Record<string, unknown>;
  [key: string]: unknown;
}

export type AIProvider = "openrouter" | "openai" | "anthropic" | "gemini" | "xai";
export type AIModelPurpose = "vision" | "chat";
export const AI_SESSION_SETTINGS_KEY = "foodverse_ai_session_settings";

export interface AIModelTarget {
  provider: AIProvider;
  model: string;
}

export interface AIModelOption {
  id: string;
  name: string;
  context_length?: number | null;
}

export interface AIProviderSettings {
  vision: AIModelTarget;
  chat: AIModelTarget;
  api_keys: Partial<Record<AIProvider, string>>;
}

export interface AIModelCatalog {
  models: AIModelOption[];
  message: string;
}

function isAIProvider(value: unknown): value is AIProvider {
  return value === "openrouter" || value === "openai" || value === "anthropic" || value === "gemini" || value === "xai";
}

function isModelTarget(value: unknown): value is AIModelTarget {
  if (typeof value !== "object" || value === null || !("provider" in value) || !("model" in value)) {
    return false;
  }
  return isAIProvider(value.provider) && typeof value.model === "string" && value.model.length > 0 && value.model.length <= 200;
}

export function readSessionAISettings(): AIProviderSettings | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(AI_SESSION_SETTINGS_KEY);
  if (!raw) return null;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Saved AI session settings are invalid. Clear them and configure AI Settings again.");
  }
  if (
    typeof value !== "object" ||
    value === null ||
    !("vision" in value) ||
    !("chat" in value) ||
    !("api_keys" in value) ||
    !isModelTarget(value.vision) ||
    !isModelTarget(value.chat) ||
    typeof value.api_keys !== "object" ||
    value.api_keys === null
  ) {
    throw new Error("Saved AI session settings are invalid. Clear them and configure AI Settings again.");
  }

  const apiKeys: Partial<Record<AIProvider, string>> = {};
  for (const [provider, key] of Object.entries(value.api_keys)) {
    if (!isAIProvider(provider) || typeof key !== "string" || key.length > 500) {
      throw new Error("Saved AI session settings are invalid. Clear them and configure AI Settings again.");
    }
    apiKeys[provider] = key;
  }
  if (!apiKeys[value.vision.provider] || !apiKeys[value.chat.provider]) {
    throw new Error("A provider key is missing. Reopen AI Settings and save your session choices again.");
  }

  return { vision: value.vision, chat: value.chat, api_keys: apiKeys };
}

export function saveSessionAISettings(settings: AIProviderSettings): void {
  if (typeof window === "undefined") {
    throw new Error("AI session settings can only be saved in a browser.");
  }
  sessionStorage.setItem(AI_SESSION_SETTINGS_KEY, JSON.stringify(settings));
}

function getSessionAISettingsHeader(): string | null {
  const settings = readSessionAISettings();
  if (!settings) return null;
  return JSON.stringify({
    vision: { ...settings.vision, api_key: settings.api_keys[settings.vision.provider] },
    chat: { ...settings.chat, api_key: settings.api_keys[settings.chat.provider] },
  });
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = typeof window !== "undefined" ? sessionStorage.getItem("foodverse_jwt") : null;
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (["/api/scan/image", "/api/scan/voice", "/api/recipes/generate"].includes(path)) {
    const aiSessionSettings = getSessionAISettingsHeader();
    if (aiSessionSettings) headers.set("X-FoodVerse-AI-Settings", aiSessionSettings);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body: unknown = await res.json();
      if (typeof body === "object" && body !== null && "detail" in body) {
        const detail = body.detail;
        message = typeof detail === "string" ? detail : JSON.stringify(detail);
      }
    } catch {
      if (res.statusText) message = `${message}: ${res.statusText}`;
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const fetchMealHistory = () => apiFetch<{ meals: MealRecord[] }>("/api/scan/history");
export const fetchPantryItems = () => apiFetch<{ items: PantryItem[] }>("/api/pantry");
export const fetchConsentStatus = () => apiFetch<{ consent_given: boolean }>("/api/privacy/consent");
export const fetchFreeAIModels = (
  request: { provider: AIProvider; purpose: AIModelPurpose; api_key?: string },
) =>
  apiFetch<AIModelCatalog>("/api/ai-settings/models", {
    method: "POST",
    body: JSON.stringify(request),
  });

export async function fetchSavedRecipes() {
  const data = await apiFetch<{
    recipes: (Recipe & {
      steps_json?: Recipe["steps"];
      ingredients_json?: Recipe["ingredients"];
    })[];
  }>("/api/recipes");

  return {
    recipes: data.recipes.map(({ steps_json, ingredients_json, ...recipe }) => ({
      ...recipe,
      steps: recipe.steps ?? steps_json ?? [],
      ingredients: recipe.ingredients ?? ingredients_json ?? [],
    })),
  };
}

export const updateConsent = (granted: boolean) =>
  apiFetch<{ consent_given: boolean }>("/api/privacy/consent", {
    method: "POST",
    body: JSON.stringify({ granted, notice_version: "v1.0" }),
  });

export const addPantryItem = (item: Omit<PantryItem, "id">) =>
  apiFetch<{ item: PantryItem }>("/api/pantry", {
    method: "POST",
    body: JSON.stringify(item),
  });

export const generateRecipe = (request: {
  ingredients: string[];
  dietary_type: string;
  allergies: string[];
  max_minutes: number;
}) => apiFetch<{ recipe: Recipe }>("/api/recipes/generate", {
  method: "POST",
  body: JSON.stringify(request),
});

export function scanFoodImage(file: File, mode: string, allergies: string[]) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", mode);
  formData.append("allergies", allergies.join(","));
  return apiFetch<ScanResponse>("/api/scan/image", { method: "POST", body: formData });
}

export const logVoiceMeal = (transcript: string, allergies: string[]) =>
  apiFetch<ScanResponse>("/api/scan/voice", {
    method: "POST",
    body: JSON.stringify({ transcript, allergies }),
  });

const api = {
  get: <T>(path: string) => apiFetch<T>(path, { method: "GET" }),
  post: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

export default api;