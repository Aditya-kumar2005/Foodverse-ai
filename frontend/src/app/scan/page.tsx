"use client";

import React, { useState } from "react";
import CameraCapture from "@/components/CameraCapture";
import VoiceController from "@/components/VoiceController";
import { logVoiceMeal, scanFoodImage } from "@/lib/api";

const SCAN_MODES = [
  { id: "nutrition", label: "Meal Macros", desc: "Calories, protein, carbs & fats" },
  { id: "freshness", label: "Freshness", desc: "Produce shelf life & storage tips" },
  { id: "hygiene", label: "Hygiene", desc: "Kitchen surface A–F safety grade" },
  { id: "label", label: "Food Label", desc: "Sugar, sodium & hidden allergens" },
] as const;

const COMMON_ALLERGIES = ["peanut", "milk", "gluten", "tree_nut", "soy", "egg"];

export default function ScanPage() {
  const [mode, setMode] = useState<(typeof SCAN_MODES)[number]["id"]>("nutrition");
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(["peanut", "milk"]);
  const [file, setFile] = useState<File | null>(null);
  const [output, setOutput] = useState<Record<string, unknown> | null>(null);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  function toggleAllergy(tag: string) {
    setSelectedAllergies((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  }

  async function handleAnalyzeImage() {
    if (!file) {
      setError("Please choose or capture a photo first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await scanFoodImage(file, mode, selectedAllergies);
      setOutput(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleVoiceLog(transcript: string) {
    setLoading(true);
    setError(null);
    try {
      const data = await logVoiceMeal(transcript, selectedAllergies);
      setOutput(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Voice log failed");
    } finally {
      setLoading(false);
    }
  }

  const resultObj = (output?.result || {}) as Record<string, unknown>;
  const allergenWarnings = (resultObj.allergen_warnings || resultObj.allergen_alerts || []) as string[];
  const shelfLifeDays = resultObj.shelf_life_days ?? resultObj.estimated_shelf_life_days;
  const storageRecommendation = resultObj.storage_recommendation ?? resultObj.storage_tip;
  const hygieneGrade = resultObj.cleanliness_grade ?? resultObj.hygiene_grade;
  const hygieneScore = resultObj.cleanliness_score ?? resultObj.hygiene_score;
  const detectedItems = (resultObj.items || []) as Array<{
    name: string;
    portion_estimate: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  }>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-8 sm:py-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">Smart Food Scanner</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Choose what you want to check, tap your allergy filters, and scan in seconds.
        </p>
      </div>

      {/* 1. Scan Mode Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {SCAN_MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[68px] rounded-2xl border p-3.5 text-left transition ${
                active
                  ? "border-[#FF5A1F] bg-[#FF5A1F]/10 shadow-sm"
                  : "border-[#E5E7EB] bg-white hover:border-gray-300"
              }`}
            >
              <p className={`text-sm font-bold ${active ? "text-[#FF5A1F]" : "text-[#111827]"}`}>{m.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6B7280]">{m.desc}</p>
            </button>
          );
        })}
      </div>

      {/* 2. Interactive Dietary & Allergy Filter Pills */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Active Allergen Guardrails (tap to toggle)
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {COMMON_ALLERGIES.map((tag) => {
            const active = selectedAllergies.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleAllergy(tag)}
                className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${
                  active
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {active ? `✓ Avoid ${tag.replace("_", " ")}` : `+ ${tag.replace("_", " ")}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Camera / File Upload + Single Primary Action */}
      <CameraCapture onImageSelected={setFile} />
      <button
        type="button"
        onClick={handleAnalyzeImage}
        disabled={loading}
        className="min-h-[48px] w-full rounded-xl bg-[#FF5A1F] py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#E04810] disabled:opacity-50"
      >
        {loading ? "Analyzing Photo..." : `Analyze ${SCAN_MODES.find((s) => s.id === mode)?.label}`}
      </button>

      {/* 4. Quick Voice / Text Meal Log */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-[#111827]">No photo? Log by voice or one-tap meal chip</h2>
        <VoiceController onTranscript={handleVoiceLog} />
      </div>

      {/* Skeleton Loader while AI processes */}
      {loading && (
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="h-5 w-1/3 animate-pulse rounded-lg bg-gray-200" />
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-gray-200" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-16 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-16 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-16 animate-pulse rounded-xl bg-gray-100" />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">{error}</div>
      )}

      {/* High-visibility hard-coded allergen alert banner */}
      {!loading && allergenWarnings.length > 0 && (
        <div className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-4 text-sm text-rose-900 shadow-sm">
          <p className="font-bold uppercase tracking-wide text-rose-700">Allergen Safety Warning</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 font-medium">
            {allergenWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Clean Visual Result Card (Progressive disclosure for raw JSON) */}
      {!loading && output && (
        <section className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-[#10B981]/10 px-3 py-1 text-xs font-semibold uppercase text-[#10B981]">
                {String(output.mode || mode)} Result
              </span>
              <h3 className="mt-2 text-xl font-bold text-[#111827]">
                {String(resultObj.meal_title || resultObj.item_name || resultObj.product_name || "Scan Complete")}
              </h3>
            </div>
            {resultObj.total_calories !== undefined && (
              <div className="rounded-xl bg-[#FF5A1F]/10 px-4 py-2 text-right">
                <p className="tabular-nums text-xl font-bold text-[#FF5A1F]">{String(resultObj.total_calories)} kcal</p>
                <p className="text-[11px] font-medium text-[#6B7280]">Estimated total</p>
              </div>
            )}
          </div>

          {/* Macro Pills if present */}
          {resultObj.protein_g !== undefined && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F9FAFB] p-3 text-center">
                <p className="text-xs text-[#6B7280]">Protein</p>
                <p className="tabular-nums mt-0.5 text-base font-bold text-[#10B981]">{String(resultObj.protein_g)}g</p>
              </div>
              <div className="rounded-xl bg-[#F9FAFB] p-3 text-center">
                <p className="text-xs text-[#6B7280]">Carbs</p>
                <p className="tabular-nums mt-0.5 text-base font-bold text-[#111827]">{String(resultObj.carbs_g)}g</p>
              </div>
              <div className="rounded-xl bg-[#F9FAFB] p-3 text-center">
                <p className="text-xs text-[#6B7280]">Fat</p>
                <p className="tabular-nums mt-0.5 text-base font-bold text-[#FF5A1F]">{String(resultObj.fat_g)}g</p>
              </div>
            </div>
          )}

          {/* Freshness / Hygiene / Label Key Metrics */}
          {resultObj.freshness_score !== undefined && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm">
              <p className="font-bold text-[#10B981]">
                Freshness Score: {String(resultObj.freshness_score)}/100
                {shelfLifeDays !== undefined ? ` · ~${String(shelfLifeDays)} days left` : ""}
              </p>
              {Array.isArray(resultObj.visual_indicators) && resultObj.visual_indicators.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-[#6B7280]">
                  {(resultObj.visual_indicators as string[]).map((indicator, index) => (
                    <li key={index}>{indicator}</li>
                  ))}
                </ul>
              )}
              {storageRecommendation && (
                <p className="mt-2 text-xs text-[#6B7280]">{String(storageRecommendation)}</p>
              )}
            </div>
          )}

          {hygieneGrade !== undefined && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm">
              <p className="font-bold text-[#111827]">
                Hygiene Grade: <span className="text-[#10B981]">{String(hygieneGrade)}</span>
                {hygieneScore !== undefined ? ` (${String(hygieneScore)}/100)` : ""}
              </p>
              {Array.isArray(resultObj.hazards_detected) && resultObj.hazards_detected.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-rose-800">
                  {(resultObj.hazards_detected as string[]).map((hazard, index) => <li key={index}>{hazard}</li>)}
                </ul>
              )}
              {Array.isArray(resultObj.remediation_steps) && resultObj.remediation_steps.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-[#6B7280]">
                  {(resultObj.remediation_steps as string[]).map((step, index) => <li key={index}>{step}</li>)}
                </ul>
              )}
            </div>
          )}

          {(resultObj.sugar_level !== undefined || resultObj.sodium_level !== undefined) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {resultObj.sugar_level !== undefined && (
                <div className="rounded-xl bg-[#F9FAFB] p-3 text-sm">
                  <p className="text-xs text-[#6B7280]">Sugar</p>
                  <p className="mt-1 font-semibold text-[#111827]">{String(resultObj.sugar_level)}</p>
                </div>
              )}
              {resultObj.sodium_level !== undefined && (
                <div className="rounded-xl bg-[#F9FAFB] p-3 text-sm">
                  <p className="text-xs text-[#6B7280]">Sodium</p>
                  <p className="mt-1 font-semibold text-[#111827]">{String(resultObj.sodium_level)}</p>
                </div>
              )}
              {resultObj.ingredient_summary !== undefined && (
                <p className="rounded-xl bg-[#F9FAFB] p-3 text-sm text-[#6B7280] sm:col-span-2">
                  {String(resultObj.ingredient_summary)}
                </p>
              )}
            </div>
          )}

          {detectedItems.length > 0 && (
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">Detected Items</p>
              {detectedItems.map((item, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl bg-[#F9FAFB] px-3.5 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-[#111827]">{item.name}</p>
                    <p className="text-xs text-[#6B7280]">{item.portion_estimate}</p>
                  </div>
                  <span className="tabular-nums font-semibold text-[#111827]">{item.calories} kcal</span>
                </div>
              ))}
            </div>
          )}

          {Boolean(resultObj.safety_disclaimer) && (
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              {String(resultObj.safety_disclaimer)}
            </p>
          )}

          {/* Progressive disclosure toggle for full technical payload */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="text-xs font-semibold text-[#6B7280] underline hover:text-[#111827]"
            >
              {showRawJson ? "Hide technical response" : "View full technical response"}
            </button>
            {showRawJson && (
              <pre className="mt-2 overflow-x-auto rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs text-[#111827]">
                {JSON.stringify(output, null, 2)}
              </pre>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
