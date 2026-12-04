import type { Metadata, Viewport } from "next";
import { Manrope, Sora } from "next/font/google";
import { AppProvider } from "@/spectra/context/AppProvider";
import { APP_NAME, APP_TAGLINE } from "@/spectra/lib/brand";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/session";
import { getMeSummary } from "@/services/profile";
import { CurrentUserProvider } from "@/spectra/context/CurrentUser";
import { NotificationsProvider } from "@/spectra/context/Notifications";
import { unreadCount } from "@/services/notifications";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
};

export const viewport: Viewport = {
  themeColor: "#060509",
  width: "device-width",
  initialScale: 1,
};

/**
 * VCOM integration (not UI): every Spectra screen is part of the signed-in app.
 * - Rendered per request so Next.js attaches the CSP nonce from middleware.
 * - Requires a valid VCOM session (checked server-side, not just the cookie).
 */
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await headers();
  const auth = await getAuth().catch(() => null);
  if (!auth) redirect("/auth/login");
  const me = await getMeSummary(auth.user._id);
  if (!me) redirect("/auth/login");
  const unread = await unreadCount(auth.user._id);

  return (
    <html lang="en" className={`${sora.variable} ${manrope.variable}`}>
      <body className="min-h-dvh">
        <CurrentUserProvider initial={me}>
          <NotificationsProvider initialUnread={unread}>
            <AppProvider>{children}</AppProvider>
          </NotificationsProvider>
        </CurrentUserProvider>
      </body>
    </html>
  );
}
