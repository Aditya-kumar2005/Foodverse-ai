"use client";

import React, { useState } from "react";
import AppNav from "@/components/AppNav";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <>
      <AppNav
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((current) => !current)}
      />
      <div
        className={`pb-24 transition-[padding] duration-200 md:pb-12 ${
          sidebarCollapsed ? "md:pl-24" : "md:pl-64"
        }`}
      >
        {children}
      </div>
    </>
  );
}
