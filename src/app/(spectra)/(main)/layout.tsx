import { AppShell } from "@/spectra/components/layout/AppShell";

/**
 * Route group for the signed-in app (Home, Explore, Category, Upload, Notifications, Profile).
 * The "(main)" folder name does not appear in URLs. Auth pages live in a separate "(auth)" group.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
