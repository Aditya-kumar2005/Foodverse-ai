"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { fetchSavedRecipes } from "@/lib/api";

interface StepItem {
  step_number: number;
  instruction: string;
  timer_seconds?: number | null;
}

interface RecipeItem {
  title: string;
  steps?: StepItem[];
}

export default function CookModePage() {
  const [recipe, setRecipe] = useState<RecipeItem | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSavedRecipes()
      .then((data) => {
        const first = data.recipes?.[0];
        if (first) setRecipe(first);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Could not load your saved recipes."),
      )
      .finally(() => setLoading(false));
  }, []);

  const steps: StepItem[] = recipe?.steps || [];

  const current = steps[stepIndex];

  useEffect(() => {
    setTimerRunning(false);
    setSecondsLeft(current?.timer_seconds ?? null);
  }, [stepIndex, current?.timer_seconds]);

  useEffect(() => {
    if (!timerRunning || secondsLeft === null || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const progressPct = steps.length ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0;
  const mins = secondsLeft !== null ? Math.floor(secondsLeft / 60) : 0;
  const secs = secondsLeft !== null ? String(secondsLeft % 60).padStart(2, "0") : "00";

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8" aria-live="polite">
        <div className="h-48 animate-pulse rounded-3xl border border-[#E5E7EB] bg-white" />
        <p className="mt-3 text-center text-sm text-[#6B7280]">Loading your saved recipe…</p>
      </main>
    );
  }

  if (error || !recipe || steps.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#111827]">
            {error ? "Couldn’t load Cook Mode" : "No saved recipe yet"}
          </h1>
          <p role={error ? "alert" : undefined} className="mx-auto mt-2 max-w-md text-sm text-[#6B7280]">
            {error || "Create a recipe in Pantry & AI Chef and allow saving to open it here."}
          </p>
          <Link
            href="/pantry"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E04810]"
          >
            Go to Pantry & AI Chef
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-3xl flex-col justify-between px-4 py-6 sm:px-8 sm:py-10">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#FF5A1F]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FF5A1F]">
            Hands-Free Cook Mode
          </span>
          <span className="tabular-nums text-xs font-semibold text-[#6B7280]">{progressPct}% complete</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#111827] sm:text-3xl">
          {recipe.title}
        </h1>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
          <div className="h-full rounded-full bg-[#10B981] transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* High-contrast, large-print step card for easy reading while cooking */}
      <div className="my-6 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-bold text-[#10B981]">
          Step {stepIndex + 1} of {steps.length}
        </p>
        <p className="mt-4 text-2xl font-bold leading-snug text-[#111827] sm:text-3xl">{current.instruction}</p>

        {secondsLeft !== null && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
            <div>
              <p className="text-xs font-medium text-[#6B7280]">Step Countdown Timer</p>
              <p className="tabular-nums text-2xl font-bold text-[#111827]">
                {mins}:{secs}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="min-h-[44px] rounded-xl bg-[#10B981] px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              {timerRunning ? "Pause Timer" : secondsLeft === 0 ? "Done!" : "Start Timer"}
            </button>
          </div>
        )}
      </div>

      {/* Large 52px thumb-friendly Previous / Next buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          disabled={stepIndex === 0}
          className="min-h-[52px] rounded-2xl border border-[#E5E7EB] bg-white text-base font-semibold text-[#111827] shadow-sm transition hover:bg-[#F9FAFB] disabled:opacity-40"
        >
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
          disabled={stepIndex >= steps.length - 1}
          className="min-h-[52px] rounded-2xl bg-[#FF5A1F] text-base font-semibold text-white shadow-sm transition hover:bg-[#E04810] disabled:opacity-40"
        >
          {stepIndex >= steps.length - 1 ? "Finished!" : "Next Step →"}
        </button>
      </div>
    </main>
  );
}
