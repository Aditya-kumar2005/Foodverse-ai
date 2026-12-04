import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "AI Food Scanner, Nutrition & Pantry Chef",
  description:
    "Scan meals, ingredients, and food labels to explore nutrition, allergens, freshness, and recipes with FoodVerse AI.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
    title: "AI Food Scanner, Nutrition & Pantry Chef | FoodVerse AI",
    description:
      "Scan meals, ingredients, and food labels to explore nutrition, allergens, freshness, and recipes with FoodVerse AI.",
  },
  twitter: {
    title: "AI Food Scanner, Nutrition & Pantry Chef | FoodVerse AI",
    description:
      "Scan meals, ingredients, and food labels to explore nutrition, allergens, freshness, and recipes with FoodVerse AI.",
  },
};

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-sm sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#10B981]/10 px-3.5 py-1 text-xs font-semibold text-[#10B981]">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          Multimodal Food Intelligence • Fast & Clean
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#111827] sm:text-5xl">
          Eat smarter, waste less, cook effortlessly.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#6B7280]">
          Snap any meal, ingredient, or nutrition label for instant calorie macros, freshness shelf-life checks,
          allergen alerts, and hands-free step-by-step recipes.
        </p>

        {/* Primary & secondary CTAs with 44px+ touch targets */}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/scan"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#FF5A1F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E04810]"
          >
            Scan Meal or Label
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3 text-sm font-semibold text-[#111827] transition hover:bg-gray-100"
          >
            View Today&apos;s Dashboard
          </Link>
        </div>

        {/* Clean 3-card feature grid */}
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF5A1F]">01 • Nutrition & Labels</p>
            <h2 className="mt-1.5 text-base font-bold text-[#111827]">Instant Macro & Allergen Scan</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Break down calories, protein, carbs, fats, and deterministic peanut, dairy, or gluten warnings.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#10B981]">02 • Freshness & Hygiene</p>
            <h2 className="mt-1.5 text-base font-bold text-[#111827]">Shelf-Life & Kitchen Audit</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Estimate remaining produce days, storage tips, and A–F kitchen surface hygiene grades.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF5A1F]">03 • Zero-Waste AI Chef</p>
            <h2 className="mt-1.5 text-base font-bold text-[#111827]">Pantry-to-Plate Cook Mode</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              Turn available pantry items into timed, large-text cooking steps built for busy kitchens.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
