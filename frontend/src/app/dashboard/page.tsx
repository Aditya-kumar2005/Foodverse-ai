"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ConsentBanner from "@/components/ConsentBanner";
import MacroRings from "@/components/MacroRings";
import { fetchMealHistory } from "@/lib/api";

interface MealRecord {
  id?: string;
  meal_title: string;
  scan_mode: string;
  total_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  logged_at?: string;
}

const FILTER_TABS = ["all", "nutrition", "voice", "label", "freshness"] as const;

export default function DashboardPage() {
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadMeals = useCallback(() => {
    setLoading(true);
    fetchMealHistory()
      .then((data) => {
        setMeals(data.meals || []);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMeals();
  }, [loadMeals]);

  const today = new Date().toDateString();
  const todayMeals = meals.filter((meal) => meal.logged_at && new Date(meal.logged_at).toDateString() === today);
  const totalCalories = todayMeals.reduce((acc, m) => acc + (Number(m.total_calories) || 0), 0);
  const totalProtein = todayMeals.reduce((acc, m) => acc + (Number(m.protein_g) || 0), 0);
  const totalCarbs = todayMeals.reduce((acc, m) => acc + (Number(m.carbs_g) || 0), 0);
  const totalFat = todayMeals.reduce((acc, m) => acc + (Number(m.fat_g) || 0), 0);

  const filteredMeals = activeFilter === "all" ? meals : meals.filter((m) => m.scan_mode === activeFilter);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8 sm:py-10">
      {/* Header with single primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">Today&apos;s Nutrition</h1>
          <p className="mt-0.5 text-sm text-[#6B7280]">Track calories, macros, and recent food scans at a glance</p>
        </div>
        <Link
          href="/scan"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E04810]"
        >
          + Scan Food
        </Link>
      </div>

      {/* Collapsible DPDP Privacy & Consent Banner */}
      <ConsentBanner onChanged={loadMeals} />

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>Could not load recent activity: {error}</span>
          <button type="button" onClick={loadMeals} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {/* Daily Progress & Macro Cards */}
      <MacroRings
        calories={totalCalories}
        goalCalories={2100}
        proteinG={Number(totalProtein.toFixed(1))}
        carbsG={Number(totalCarbs.toFixed(1))}
        fatG={Number(totalFat.toFixed(1))}
      />

      {/* Recent Scans Section with filter pills & skeleton loaders */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#111827]">Recent Activity</h2>
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${
                  activeFilter === tab
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-5" />
            ))}
          </div>
        ) : filteredMeals.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
            <p className="text-base font-semibold text-[#111827]">
              {activeFilter === "all" ? "No meals logged yet" : `No ${activeFilter} scans yet`}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#6B7280]">
              Allow saving above, then snap a meal photo or log with your voice to see your macros here.
            </p>
            <Link
              href="/scan"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E04810]"
            >
              Start Your First Scan
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredMeals.map((meal, idx) => (
              <div
                key={meal.id || idx}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm transition hover:border-gray-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#10B981]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#10B981]">
                    {meal.scan_mode}
                  </span>
                  <span className="tabular-nums text-sm font-bold text-[#FF5A1F]">{meal.total_calories} kcal</span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-[#111827]">{meal.meal_title}</h3>
                <div className="mt-3 flex gap-3 border-t border-[#E5E7EB] pt-3 text-xs font-medium text-[#6B7280]">
                  <span>Protein: <strong className="text-[#111827]">{meal.protein_g}g</strong></span>
                  <span>Carbs: <strong className="text-[#111827]">{meal.carbs_g}g</strong></span>
                  <span>Fat: <strong className="text-[#111827]">{meal.fat_g}g</strong></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
