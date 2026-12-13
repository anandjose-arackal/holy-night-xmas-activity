import type { Metadata, Viewport } from "next";
import { Anek_Malayalam, Merriweather, Noto_Sans, Noto_Sans_Malayalam } from "next/font/google";
import { Frost } from "@/components/Frost";
import { SnowFooter } from "@/components/SnowFooter";
import { Splash } from "@/components/Splash";
import "./globals.css";

const latin = Noto_Sans({ variable: "--font-latin", subsets: ["latin"] });
const malayalam = Noto_Sans_Malayalam({ variable: "--font-ml", subsets: ["malayalam"] });
// Condensed Malayalam for headings and tight labels; the width axis lets font-stretch narrow it.
const malayalamTight = Anek_Malayalam({ variable: "--font-ml-tight", subsets: ["malayalam"], axes: ["wdth"] });
// Headings on the day screens; Malayalam falls back to Anek Malayalam.
const serif = Merriweather({ variable: "--font-serif", subsets: ["latin"], weight: ["700", "900"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Bethlehem — 27 days to Christmas",
  description: "A daily Scripture, prayer and kindness journey for children, building a Bethlehem village on the way to Christmas.",
};

export const viewport: Viewport = { themeColor: "#24151a", viewportFit: "cover" };

// Chrome with site data (cookies) blocked throws SecurityError on any localStorage read, which crashed every page.
// Swap in an in-memory store before the app runs. shortcut: nothing persists, so these users sign in on each visit.
const storageFallback = `for (const k of ["localStorage", "sessionStorage"]) {
  try { window[k].getItem("_"); } catch {
    const m = new Map();
    Object.defineProperty(window, k, { configurable: true, value: {
      getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => void m.set(x, String(v)),
      removeItem: (x) => void m.delete(x), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
      get length() { return m.size; },
    } });
  }
}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" translate="no" className={`${latin.variable} ${malayalam.variable} ${malayalamTight.variable} ${serif.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: storageFallback }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <SnowFooter />
        <Frost />
        <Splash />
      </body>
    </html>
  );
}
