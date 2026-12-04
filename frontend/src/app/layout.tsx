import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AppNav from "@/components/AppNav";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "FoodVerse AI — Smart Nutrition, Freshness & AI Chef",
  description: "Clean, fast multimodal food scanner, pantry tracker, and hands-free AI recipe assistant.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F9FAFB] font-sans text-[#111827] antialiased">
        <AppNav />
        {/* Responsive shell: leaves space for fixed left sidebar on desktop and bottom nav on mobile */}
        <div className="pb-24 md:pb-12 md:pl-64">{children}</div>
      </body>
    </html>
  );
}
