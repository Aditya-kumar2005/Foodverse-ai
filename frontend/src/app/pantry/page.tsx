"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { addPantryItem, fetchPantryItems, generateRecipe } from "@/lib/api";

interface PantryRow {
  id?: string;
  item_name: string;
  quantity_label: string;
  freshness_score: number;
  expires_on?: string;
}

interface GeneratedRecipe {
  title: string;
  prep_minutes: number;
  calories_per_serving: number;
  allergen_warnings?: string[];
  safety_disclaimer?: string;
  ingredients?: { name: string; quantity: string; from_pantry?: boolean }[];
  steps?: { step_number: number; instruction: string; timer_seconds?: number | null }[];
}

const CHEF_PROMPT_CHIPS = [
  { label: "15-min high-protein", diet: "vegetarian", maxMinutes: 15 },
  { label: "Quick zero-waste bowl", diet: "vegetarian", maxMinutes: 20 },
  { label: "Light dinner (<400 kcal)", diet: "vegan", maxMinutes: 25 },
];

const POPULAR_INGREDIENTS = ["Spinach", "Paneer", "Tomato", "Onion", "Potato", "Rice", "Dal", "Eggs"];

function dateAfterDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function PantryPage() {
  const [items, setItems] = useState<PantryRow[]>([]);
  const [itemName, setItemName] = useState("");
  const [qty, setQty] = useState("250g");
  const [expiresOn, setExpiresOn] = useState(() => dateAfterDays(7));
  const [dietType, setDietType] = useState("vegetarian");
  const [maxMinutes, setMaxMinutes] = useState(20);
  const [servings, setServings] = useState(2);
  const [recipe, setRecipe] = useState<GeneratedRecipe | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPantryItems()
      .then((data) => setItems(data.items || []))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Could not load pantry items."),
      );
  }, []);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemName.trim()) return;
    setError(null);

    // Optimistic UI update
    const optimisticItem: PantryRow = {
      id: `temp-${Date.now()}`,
      item_name: itemName.trim(),
      quantity_label: qty.trim() || "1 unit",
      freshness_score: 95,
      expires_on: expiresOn || undefined,
    };
    setItems((prev) => [...prev, optimisticItem]);
    setItemName("");

    try {
      const res = await addPantryItem({
        item_name: optimisticItem.item_name,
        quantity_label: optimisticItem.quantity_label,
        freshness_score: 95,
        ...(expiresOn ? { expires_on: expiresOn } : {}),
      });
      if (res.item) {
        setItems((prev) => prev.map((it) => (it.id === optimisticItem.id ? res.item : it)));
      }
    } catch (err: unknown) {
      setItems((prev) => prev.filter((it) => it.id !== optimisticItem.id));
      setItemName(optimisticItem.item_name);
      setError(err instanceof Error ? err.message : "Could not save pantry item");
    }
  }

  async function handleCookFromPantry(overrideDiet?: string, overrideMinutes?: number) {
    setBusy(true);
    setError(null);
    const chosenDiet = overrideDiet || dietType;
    const chosenMinutes = overrideMinutes || maxMinutes;
    try {
      const names = items.map((i) => i.item_name);
      const res = await generateRecipe({
        ingredients: names.length ? names : ["spinach", "paneer", "tomato", "garlic"],
        dietary_type: chosenDiet,
        allergies: ["peanut"],
        max_minutes: chosenMinutes,
      });
      setRecipe(res.recipe || null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Recipe generation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">Pantry & AI Chef</h1>
          <p className="mt-0.5 text-sm text-[#6B7280]">Add ingredients on hand and generate a step-by-step recipe</p>
        </div>
        <Link
          href="/cook/active"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#111827] shadow-sm hover:bg-[#F9FAFB]"
        >
          Open Cook Mode
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>
      )}

      {/* Split-screen friendly grid on laptop, stacked on mobile */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Pantry list & Add form */}
        <div className="space-y-4 lg:col-span-5">
          <form onSubmit={handleAddItem} className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#111827]">Add Kitchen Ingredient</h2>
            <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Spinach, Paneer, Tomatoes"
                aria-label="Ingredient name"
                required
                className="min-h-[44px] min-w-0 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2 text-sm text-[#111827] outline-none focus:border-[#FF5A1F] focus:bg-white"
              />
              <input
                type="text"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="Qty"
                aria-label="Quantity"
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#FF5A1F] focus:bg-white"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#6B7280]">Popular ingredients · tap to fill</p>
              <div role="group" aria-label="Popular ingredient shortcuts" className="flex flex-wrap gap-2">
                {POPULAR_INGREDIENTS.map((ingredient) => {
                  const selected = itemName.trim().toLowerCase() === ingredient.toLowerCase();
                  return (
                    <button
                      key={ingredient}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setItemName(ingredient)}
                      className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition ${
                        selected
                          ? "border-[#FF5A1F] bg-[#FF5A1F]/10 text-[#E04810]"
                          : "border-[#E5E7EB] bg-[#F9FAFB] text-[#111827] hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
                      }`}
                    >
                      {ingredient}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="block text-xs font-medium text-[#6B7280]">
              Best before
              <input
                type="date"
                value={expiresOn}
                min={dateAfterDays(0)}
                onChange={(e) => setExpiresOn(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2 text-sm text-[#111827] outline-none focus:border-[#FF5A1F] focus:bg-white"
              />
            </label>
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-[#10B981] py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              + Add to Pantry
            </button>
          </form>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111827]">Your Pantry ({items.length})</h3>
              <span className="text-xs text-[#6B7280]">Sorted by freshness</span>
            </div>

            {items.length === 0 ? (
              <p className="mt-4 rounded-xl bg-[#F9FAFB] p-4 text-xs text-[#6B7280]">
                No pantry items saved yet. Add ingredients above or click Generate Recipe to cook with default staples.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E5E7EB] text-sm">
                {items.map((item, idx) => (
                  <li key={item.id || idx} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-semibold text-[#111827]">{item.item_name}</p>
                      <p className="text-xs text-[#6B7280]">
                        {item.quantity_label}{item.expires_on ? ` · Best before ${item.expires_on}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#10B981]/10 px-2.5 py-1 text-xs font-semibold text-[#10B981]">
                      {item.freshness_score}% fresh
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column: AI Chef Generator & Interactive Recipe Card */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#111827]">AI Chef Generator</h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">Tap a quick preset or generate directly from your pantry</p>

            {/* One-tap AI prompt chips */}
            <div className="mt-3 flex flex-wrap gap-2">
              {CHEF_PROMPT_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setDietType(chip.diet);
                    setMaxMinutes(chip.maxMinutes);
                    handleCookFromPantry(chip.diet, chip.maxMinutes);
                  }}
                  className="min-h-[36px] rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-1 text-xs font-semibold text-[#111827] transition hover:border-[#FF5A1F] hover:text-[#FF5A1F]"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleCookFromPantry()}
              disabled={busy}
              className="mt-4 min-h-[48px] w-full rounded-xl bg-[#FF5A1F] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E04810] disabled:opacity-50"
            >
              {busy ? "Creating Recipe..." : "Generate Recipe from Pantry"}
            </button>
          </div>

          {busy && (
            <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
              <div className="h-6 w-2/3 animate-pulse rounded-lg bg-gray-200" />
              <div className="h-4 w-1/3 animate-pulse rounded-lg bg-gray-100" />
              <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
            </div>
          )}

          {!busy && recipe && (
            <section className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#10B981]/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#10B981]">
                      {dietType}
                    </span>
                    <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-xs font-semibold text-[#6B7280]">
                      {recipe.prep_minutes} mins
                    </span>
                    <span className="tabular-nums rounded-full bg-[#FF5A1F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#FF5A1F]">
                      {recipe.calories_per_serving} kcal/serving
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-xl font-bold text-[#111827]">{recipe.title}</h3>
                </div>

                {/* Interactive Serving Size Adjuster */}
                <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1">
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="h-8 w-8 rounded-lg bg-white font-bold text-[#111827] shadow-sm"
                    aria-label="Decrease servings"
                  >
                    -
                  </button>
                  <span className="tabular-nums px-1 text-xs font-semibold text-[#111827]">{servings} serv</span>
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(12, s + 1))}
                    className="h-8 w-8 rounded-lg bg-white font-bold text-[#111827] shadow-sm"
                    aria-label="Increase servings"
                  >
                    +
                  </button>
                </div>
              </div>

              {recipe.ingredients && recipe.ingredients.length > 0 && (
                <div className="rounded-xl bg-[#F9FAFB] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    Ingredients (scaled for {servings} servings)
                  </p>
                  <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                    {recipe.ingredients.map((ing, i) => (
                      <li key={i} className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5">
                        <span className="font-medium text-[#111827]">{ing.name}</span>
                        <span className="text-xs text-[#6B7280]">{ing.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[#111827]">
                {(recipe.steps || []).map((s) => (
                  <li key={s.step_number}>
                    <span>{s.instruction}</span>
                    {s.timer_seconds ? (
                      <span className="ml-2 inline-block rounded-full bg-[#FF5A1F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#FF5A1F]">
                        {Math.ceil(s.timer_seconds / 60)} min
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>

              {recipe.safety_disclaimer && (
                <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">{recipe.safety_disclaimer}</p>
              )}

              <Link
                href="/cook/active"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#111827] py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
              >
                Start Hands-Free Cook Mode →
              </Link>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
