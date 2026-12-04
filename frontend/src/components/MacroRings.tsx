"use client";

import React from "react";

interface MacroRingsProps {
  calories?: number;
  goalCalories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
}

export default function MacroRings({
  calories = 0,
  goalCalories = 2100,
  proteinG = 0,
  carbsG = 0,
  fatG = 0,
}: MacroRingsProps) {
  const pct = goalCalories > 0 ? Math.min(100, Math.round((calories / goalCalories) * 100)) : 0;

  return (
    <section
      aria-label="Daily macro totals"
      className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-[#111827]">Today&apos;s macros</span>
        <span className="text-xs font-medium text-[#10B981]">{pct}% of {goalCalories} kcal</span>
      </div>
      <div className="mt-2 text-2xl font-bold text-[#111827]">{calories} kcal</div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-[#6B7280]">
        <div className="rounded-xl bg-[#F9FAFB] p-3">Protein: <strong className="text-[#111827]">{proteinG}g</strong></div>
        <div className="rounded-xl bg-[#F9FAFB] p-3">Carbs: <strong className="text-[#111827]">{carbsG}g</strong></div>
        <div className="rounded-xl bg-[#F9FAFB] p-3">Fat: <strong className="text-[#111827]">{fatG}g</strong></div>
      </div>
    </section>
  );
}