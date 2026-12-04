import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AppNav from "@/components/AppNav";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

const siteUrl = new URL("https://foodverse-ai-healthbenefit.vercel.app");
const siteDescription =
  "Analyze meal nutrition, check food labels and freshness, manage pantry ingredients, and create step-by-step recipes with FoodVerse AI.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "FoodVerse AI | AI Food Scanner, Nutrition & Pantry Chef",
    template: "%s | FoodVerse AI",
  },
  description: siteDescription,
  applicationName: "FoodVerse AI",
  keywords: [
    "FoodVerse AI",
    "AI food scanner",
    "meal nutrition analysis",
    "food label scanner",
    "allergen detection",
    "food freshness checker",
    "pantry tracker",
    "AI recipe assistant",
    "kitchen hygiene checker",
  ],
  openGraph: {
    type: "website",
    siteName: "FoodVerse AI",
    title: "FoodVerse AI | AI Food Scanner, Nutrition & Pantry Chef",
    description: siteDescription,
  },
  twitter: {
    card: "summary",
    title: "FoodVerse AI | AI Food Scanner, Nutrition & Pantry Chef",
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  manifest: "/manifest.json",
};

const webApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "FoodVerse AI",
  url: siteUrl.toString(),
  applicationCategory: "HealthApplication",
  operatingSystem: "Web browser",
  description: siteDescription,
  featureList: [
    "Meal nutrition and food label analysis",
    "Food freshness and kitchen hygiene checks",
    "Pantry tracking and step-by-step recipe generation",
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F9FAFB] font-sans text-[#111827] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(webApplicationSchema).replace(/</g, "\\u003c"),
          }}
        />
        <AppNav />
        {/* Responsive shell: leaves space for fixed left sidebar on desktop and bottom nav on mobile */}
        <div className="pb-24 md:pb-12 md:pl-64">{children}</div>
      </body>
    </html>
  );
}
