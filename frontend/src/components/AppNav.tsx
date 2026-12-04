"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", short: "Home", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
  { href: "/scan", label: "Smart Scan", short: "Scan", icon: "M3 7h4l2-2h6l2 2h4v12H3V7zm9 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" },
  { href: "/pantry", label: "Pantry & Chef", short: "Chef", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/cook/active", label: "Cook Mode", short: "Cook", icon: "M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" },
];

export default function AppNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop / Laptop Fixed Left Sidebar (256px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-[#E5E7EB] bg-white px-5 py-6 md:flex">
        <div>
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A1F] text-base font-bold text-white shadow-sm">
              FV
            </span>
            <div>
              <p className="text-base font-bold tracking-tight text-[#111827]">FoodVerse AI</p>
              <p className="text-[11px] font-medium text-[#10B981]">Smart Kitchen & Nutrition</p>
            </div>
          </Link>

          <nav className="mt-8 space-y-1.5" aria-label="Primary Sidebar">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#FF5A1F]/10 font-semibold text-[#FF5A1F]"
                      : "text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                  }`}
                >
                  <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                  </svg>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            <p className="text-xs font-semibold text-[#111827]">Privacy Shield Active</p>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
            EXIF/GPS stripped & allergen guardrails enabled on every scan.
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (44px+ thumb targets) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white/95 px-2 py-1.5 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-2 py-1 text-xs font-medium transition ${
                  active ? "bg-[#FF5A1F]/10 font-semibold text-[#FF5A1F]" : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                </svg>
                <span className="mt-0.5">{item.short}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
