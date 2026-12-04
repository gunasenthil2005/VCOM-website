import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Atkinson_Hyperlegible } from "next/font/google";
import { headers } from "next/headers";
import "@/styles/globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", display: "swap" });

export const metadata: Metadata = {
  title: { default: "VCOM — short videos, real conversations", template: "%s · VCOM" },
  description: "Watch and make short videos, join communities around what you care about, and talk with people who get it.",
  applicationName: "VCOM",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/vcom.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#17143a" },
    { media: "(prefers-color-scheme: light)", color: "#f5f4ff" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Render every page per request. The CSP in middleware uses a per-request
 * nonce, which Next.js can only attach to scripts on dynamically rendered
 * pages; a statically prerendered page would have its scripts blocked. It also
 * means runtime checks (e.g. "is the backend configured?") reflect the current
 * environment variables instead of those present at build time.
 */
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await headers(); // opt into request-time rendering so Next applies the CSP nonce
  return (
    <html lang="en" className={`${bricolage.variable} ${atkinson.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
