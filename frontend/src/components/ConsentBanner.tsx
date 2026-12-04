"use client";

import React, { useCallback, useEffect, useState } from "react";
import { fetchConsentStatus, updateConsent } from "@/lib/api";

interface ConsentBannerProps {
  onChanged?: () => void;
}

export default function ConsentBanner({ onChanged }: ConsentBannerProps) {
  const [consent, setConsent] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConsent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const status = await fetchConsentStatus();
      setConsent(status.consent_given);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load privacy settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConsent();
  }, [loadConsent]);

  async function saveConsent(granted: boolean) {
    setSaving(true);
    setError(null);
    try {
      const status = await updateConsent(granted);
      setConsent(status.consent_given);
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your privacy choice.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-1">
        <p className="font-semibold text-[#111827]">
          {loading
            ? "Checking your privacy preference…"
            : consent
              ? "Saving is enabled"
              : "Choose whether FoodVerse can save your food data"}
        </p>
        <p className="text-xs leading-relaxed text-[#6B7280]">
          Scans still work when you decline. If enabled, meal logs, pantry items, and recipes are saved to your account.
        </p>
        {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {error && (
          <button
            type="button"
            onClick={() => void loadConsent()}
            disabled={loading || saving}
            className="min-h-[40px] rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#111827] disabled:opacity-50"
          >
            Retry
          </button>
        )}
        {!loading && consent !== null && (
          consent ? (
            <button
              type="button"
              onClick={() => void saveConsent(false)}
              disabled={saving}
              className="min-h-[40px] rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#111827] disabled:opacity-50"
            >
              {saving ? "Saving…" : "Turn off saving"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void saveConsent(false)}
                disabled={saving}
                className="min-h-[40px] rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#111827] disabled:opacity-50"
              >
                {saving ? "Saving…" : "Use without saving"}
              </button>
              <button
                type="button"
                onClick={() => void saveConsent(true)}
                disabled={saving}
                className="min-h-[40px] rounded-xl bg-[#10B981] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving…" : "Allow saving"}
              </button>
            </>
          )
        )}
      </div>
    </section>
  );
}