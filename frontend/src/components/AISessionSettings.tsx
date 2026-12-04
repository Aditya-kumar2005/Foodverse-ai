"use client";

import React, { useEffect, useState } from "react";
import {
  AIModelPurpose,
  AIModelTarget,
  AIModelCatalog,
  AIProvider,
  AIProviderSettings,
  fetchFreeAIModels,
  readSessionAISettings,
  saveSessionAISettings,
  AI_SESSION_SETTINGS_KEY,
} from "@/lib/api";

const PROVIDERS: { id: AIProvider; label: string }[] = [
  { id: "openrouter", label: "OpenRouter" },
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic / Claude" },
  { id: "gemini", label: "Google Gemini" },
  { id: "xai", label: "xAI / Grok" },
];

const DEFAULT_SETTINGS: AIProviderSettings = {
  vision: { provider: "openrouter", model: "" },
  chat: { provider: "openrouter", model: "" },
  api_keys: {},
};

type RoleCatalogs = Partial<Record<AIModelPurpose, AIModelCatalog & { provider: AIProvider }>>;

export default function AISessionSettings() {
  const [settings, setSettings] = useState<AIProviderSettings>(DEFAULT_SETTINGS);
  const [keyDrafts, setKeyDrafts] = useState<Partial<Record<AIProvider, string>>>({});
  const [modelCatalogs, setModelCatalogs] = useState<RoleCatalogs>({});
  const [catalogErrors, setCatalogErrors] = useState<Partial<Record<AIModelPurpose, string>>>({});
  const [loadingCatalog, setLoadingCatalog] = useState<AIModelPurpose | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    sessionStorage.removeItem("foodverse_admin_token");
    try {
      const current = readSessionAISettings();
      if (current) {
        setSettings(current);
        setSaved(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read saved session settings.");
    }
  }, []);

  const updateTarget = (field: AIModelPurpose, changes: Partial<AIModelTarget>) => {
    sessionStorage.removeItem(AI_SESSION_SETTINGS_KEY);
    setSettings((current) => ({
      ...current,
      [field]: {
        ...current[field],
        ...changes,
        ...(changes.provider && changes.provider !== current[field].provider ? { model: "" } : {}),
      },
    }));
    if (changes.provider) {
      setModelCatalogs((current) => ({ ...current, [field]: undefined }));
      setCatalogErrors((current) => ({ ...current, [field]: undefined }));
    }
    setSaved(false);
    setError(null);
    setNotice(null);
  };

  const updateProviderKey = (provider: AIProvider, value: string) => {
    sessionStorage.removeItem(AI_SESSION_SETTINGS_KEY);
    setKeyDrafts((current) => ({ ...current, [provider]: value }));
    setSettings((current) => {
      const api_keys = { ...current.api_keys };
      if (value.trim()) {
        api_keys[provider] = value;
      } else {
        delete api_keys[provider];
      }
      return { ...current, api_keys };
    });
    setModelCatalogs((current) => ({
      ...current,
      vision: settings.vision.provider === provider ? undefined : current.vision,
      chat: settings.chat.provider === provider ? undefined : current.chat,
    }));
    setSaved(false);
    setError(null);
    setNotice(null);
  };

  const loadFreeModels = async (field: AIModelPurpose) => {
    const provider = settings[field].provider;
    const apiKey = settings.api_keys[provider]?.trim() || "";
    if (provider === "openrouter" && !apiKey) {
      setCatalogErrors((current) => ({ ...current, [field]: "Enter your OpenRouter API key first." }));
      return;
    }

    setLoadingCatalog(field);
    setCatalogErrors((current) => ({ ...current, [field]: undefined }));
    try {
      const catalog = await fetchFreeAIModels({
        provider,
        purpose: field,
        api_key: provider === "openrouter" ? apiKey : "",
      });
      if (
        settings[field].provider === provider &&
        settings[field].model &&
        !catalog.models.some((model) => model.id === settings[field].model)
      ) {
        sessionStorage.removeItem(AI_SESSION_SETTINGS_KEY);
        setSaved(false);
      }
      setModelCatalogs((current) => ({ ...current, [field]: { ...catalog, provider } }));
      setSettings((current) => {
        const target = current[field];
        if (target.provider !== provider || catalog.models.some((model) => model.id === target.model)) {
          return current;
        }
        return { ...current, [field]: { ...target, model: "" } };
      });
    } catch (err) {
      setCatalogErrors((current) => ({
        ...current,
        [field]: err instanceof Error ? err.message : "Could not load verified free models.",
      }));
      setModelCatalogs((current) => ({ ...current, [field]: undefined }));
    } finally {
      setLoadingCatalog(null);
    }
  };

  const canSave = (["vision", "chat"] as const).every((field) => {
    const catalog = modelCatalogs[field];
    const target = settings[field];
    return (
      catalog?.provider === target.provider &&
      Boolean(settings.api_keys[target.provider]?.trim()) &&
      catalog.models.some((model) => model.id === target.model)
    );
  });

  const saveSettings = () => {
    setError(null);
    setNotice(null);
    if (!canSave) {
      setError("Load a verified free model and choose one for both vision and chat before saving.");
      return;
    }
    try {
      saveSessionAISettings(settings);
      setKeyDrafts({});
      setSaved(true);
      setNotice("Models and provider keys are saved for this browser session only.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this session's AI settings.");
    }
  };

  const clearSettings = () => {
    sessionStorage.removeItem(AI_SESSION_SETTINGS_KEY);
    setSettings(DEFAULT_SETTINGS);
    setKeyDrafts({});
    setModelCatalogs({});
    setCatalogErrors({});
    setSaved(false);
    setError(null);
    setNotice("Session AI settings and provider keys have been cleared.");
  };

  const renderModelTarget = (label: string, field: AIModelPurpose) => {
    const target = settings[field];
    const catalog = modelCatalogs[field]?.provider === target.provider ? modelCatalogs[field] : undefined;
    const selectedModelIsVerified = Boolean(catalog?.models.some((model) => model.id === target.model));

    return (
      <div className="min-w-0">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[#111827]">{label}</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            {field === "vision" ? "Food photos, labels, freshness, and kitchen scans." : "Recipes, meal descriptions, and other text tasks."}
          </p>
        </div>
        <div className="grid gap-4">
          <label className="block text-sm font-semibold text-[#374151]">
            Provider
            <select
              value={target.provider}
              onChange={(event) => updateTarget(field, { provider: event.target.value as AIProvider })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal text-[#111827] outline-none focus:border-[#FF5A1F] focus:ring-2 focus:ring-[#FF5A1F]/15"
            >
              {PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>{provider.label}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#374151]">
            Verified free model
            <select
              value={target.model}
              onChange={(event) => updateTarget(field, { model: event.target.value })}
              disabled={!catalog?.models.length}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-normal text-[#111827] outline-none focus:border-[#FF5A1F] focus:ring-2 focus:ring-[#FF5A1F]/15 disabled:bg-[#F9FAFB]"
            >
              <option value="">{catalog ? "Choose a verified free model" : "Find free models first"}</option>
              {target.model && !selectedModelIsVerified && (
                <option value={target.model}>Saved model — refresh to verify</option>
              )}
              {catalog?.models.map((model) => (
                <option key={model.id} value={model.id}>{model.name} — {model.id}</option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={() => void loadFreeModels(field)}
          disabled={loadingCatalog !== null}
          className="mt-4 min-h-[40px] rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-semibold text-[#111827] hover:border-[#FF5A1F] disabled:opacity-60"
        >
          {loadingCatalog === field ? "Loading free models..." : "Find free models"}
        </button>
        <p aria-live="polite" className={`mt-2 text-xs leading-5 ${catalogErrors[field] ? "text-red-700" : "text-[#6B7280]"}`}>
          {catalogErrors[field] ||
            catalog?.message ||
            (target.provider === "openrouter"
              ? "Enter your OpenRouter key above. Only models with catalog-verified $0 pricing are listed."
              : "This provider's catalog does not verify per-model $0 pricing, so strict free-only mode has no selectable models here.")}
        </p>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#FF5A1F]">Personal controls</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">AI provider settings</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#6B7280]">
            Add your own provider keys and choose separate models for vision and chat. No admin token is needed.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${saved ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
          {saved ? "Saved for this session" : "Not saved"}
        </span>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-base font-bold text-[#111827]">Provider keys and model choices</h2>
          <p className="mt-1 text-sm leading-6 text-[#6B7280]">
            Choose a provider for vision and chat. Only the keys for those providers are shown here.
          </p>
        </div>

        <div className="mt-5 border-t border-[#E5E7EB] pt-5">
          <h3 className="text-sm font-bold text-[#111827]">Provider API keys</h3>
          <p className="mt-1 text-xs leading-5 text-[#6B7280]">
            Existing keys stay hidden. Leave a key blank to keep it, or enter a new key to replace it. Changes are stored for this browser tab when you save.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {Array.from(new Set([settings.vision.provider, settings.chat.provider])).map((providerId) => {
              const provider = PROVIDERS.find((item) => item.id === providerId);
              if (!provider) return null;
              const hasKey = Boolean(settings.api_keys[provider.id]?.trim());

              return (
                <div key={provider.id}>
                  <label htmlFor={`key-${provider.id}`} className="block text-sm font-semibold text-[#374151]">
                    <span className="flex items-center justify-between gap-2">
                      <span>{provider.label} API key</span>
                      <span className="text-xs font-medium text-[#6B7280]">
                        {hasKey ? "Key ready" : "No key entered"}
                      </span>
                    </span>
                    <input
                      id={`key-${provider.id}`}
                      type="password"
                      autoComplete="new-password"
                      maxLength={500}
                      value={keyDrafts[provider.id] || ""}
                      onChange={(event) => updateProviderKey(provider.id, event.target.value)}
                      disabled={loadingCatalog !== null}
                      placeholder={hasKey ? "Key hidden — enter a replacement" : "Paste your API key"}
                      className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D1D5DB] px-3 text-sm font-normal outline-none focus:border-[#FF5A1F]"
                    />
                  </label>
                  {hasKey && (
                    <button
                      type="button"
                      onClick={() => updateProviderKey(provider.id, "")}
                      disabled={loadingCatalog !== null}
                      className="mt-1 text-xs font-semibold text-[#6B7280] underline underline-offset-2 hover:text-[#B42318] disabled:opacity-60"
                    >
                      Remove key
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-sm leading-5 text-amber-900">
          Free-only mode is strict: the app lists a model only when its catalog verifies $0 pricing and the required capabilities. OpenRouter currently provides that evidence; other providers may show no choices.
        </p>

        <div className="mt-5 grid gap-6 border-t border-[#E5E7EB] pt-5 lg:grid-cols-2 lg:gap-8">
          {renderModelTarget("Vision model", "vision")}
          <div className="border-t border-[#E5E7EB] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {renderModelTarget("Chat model", "chat")}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <p className="max-w-2xl text-xs leading-5 text-[#6B7280]">
          Saving keeps settings only for this browser tab session. In production, use HTTPS. Free pricing does not guarantee availability, quotas, or future pricing.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={clearSettings}
            className="min-h-[44px] rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#374151] hover:bg-[#F9FAFB]"
          >
            Clear session
          </button>
          <button
            type="button"
            onClick={saveSettings}
            disabled={!canSave}
            className="min-h-[44px] rounded-xl bg-[#FF5A1F] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#E04810] disabled:opacity-60"
          >
            Save for this session
          </button>
        </div>
      </div>
    </main>
  );
}
