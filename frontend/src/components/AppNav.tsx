"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", short: "Home", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
  { href: "/scan", label: "Smart Scan", short: "Scan", icon: "M3 7h4l2-2h6l2 2h4v12H3V7zm9 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" },
  { href: "/pantry", label: "Pantry & Chef", short: "Chef", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/cook/active", label: "Cook Mode", short: "Cook", icon: "M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" },
  { href: "/settings/ai", label: "AI Settings", short: "AI", icon: "M12 8a4 4 0 100 8 4 4 0 000-8zm8.2 4a8.2 8.2 0 01-.1 1.2l1.5 1.2-1.5 2.6-1.8-.7a8.5 8.5 0 01-2.1 1.2l-.3 1.9h-3l-.3-1.9a8.5 8.5 0 01-2.1-1.2l-1.8.7-1.5-2.6 1.5-1.2a8.2 8.2 0 010-2.4L7.2 9.6l1.5-2.6 1.8.7a8.5 8.5 0 012.1-1.2l.3-1.9h3l.3 1.9a8.5 8.5 0 012.1 1.2l1.8-.7 1.5 2.6-1.5 1.2c.1.4.1.8.1 1.2z" },
];

interface AppNavProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function AppNav({ collapsed, onToggle }: AppNavProps) {
  const pathname = usePathname();

  return (
    <>
      <aside
        id="desktop-sidebar"
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col justify-between border-r border-[#E5E7EB] bg-white py-6 transition-[width] duration-200 md:flex ${
          collapsed ? "w-24 px-3" : "w-64 px-5"
        }`}
      >
        <div>
          <div>
            <Link
              href="/"
              aria-label={collapsed ? "FoodVerse AI home" : undefined}
              className={`flex items-center ${collapsed ? "justify-center" : "gap-2.5 px-2"}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A1F] text-base font-bold text-white shadow-sm">
                FV
              </span>
              {!collapsed && (
                <div>
                  <p className="text-base font-bold tracking-tight text-[#111827]">FoodVerse AI</p>
                  <p className="whitespace-nowrap text-[11px] font-medium text-[#10B981]">Smart Kitchen & Nutrition</p>
                </div>
              )}
            </Link>
            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-controls="desktop-sidebar"
              aria-expanded={!collapsed}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={onToggle}
              className={`mt-4 flex min-h-[36px] w-full items-center rounded-lg border border-[#E5E7EB] text-[#6B7280] transition hover:bg-[#F9FAFB] hover:text-[#111827] ${
                collapsed ? "justify-center px-0" : "justify-between px-3"
              }`}
            >
              {!collapsed && <span className="text-xs font-medium">Collapse sidebar</span>}
              <svg
                className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          </div>

          <nav className="mt-8 space-y-1.5" aria-label="Primary Sidebar">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={`flex min-h-[44px] items-center rounded-xl py-2.5 text-sm font-medium transition ${
                    collapsed ? "justify-center px-0" : "gap-3 px-3.5"
                  } ${
                    active
                      ? "bg-[#FF5A1F]/10 font-semibold text-[#FF5A1F]"
                      : "text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                  }`}
                >
                  <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                  </svg>
                  <span className={collapsed ? "sr-only" : ""}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          title={collapsed ? "Privacy Shield Active" : undefined}
          className={`rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] ${collapsed ? "flex justify-center p-3" : "p-4"}`}
        >
          <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}>
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            {!collapsed && <p className="text-xs font-semibold text-[#111827]">Privacy Shield Active</p>}
          </div>
          {!collapsed && (
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
              EXIF/GPS stripped & allergen guardrails enabled on every scan.
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (44px+ thumb targets) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white/95 px-2 py-1.5 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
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
