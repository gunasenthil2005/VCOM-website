"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { VideoPlayerModal } from "@/spectra/components/video/VideoPlayerModal";
import { LogoMark } from "./Logo";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * Layout for every signed-in screen: sidebar (desktop/tablet), top bar,
 * bottom nav (mobile) and the global video player.
 * New users without saved interests are sent to /interests first.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { ready, interests } = useApp();
  const router = useRouter();
  const needsOnboarding = ready && interests.length === 0;

  useEffect(() => {
    if (needsOnboarding) router.replace("/interests");
  }, [needsOnboarding, router]);

  if (!ready || needsOnboarding) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="animate-pulse">
          <LogoMark size={56} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <Sidebar />
      <div className="md:pl-20 lg:pl-64">
        <TopBar />
        <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-5 sm:px-6 md:pb-12 lg:px-8 lg:pt-6">{children}</main>
      </div>
      <BottomNav />
      <VideoPlayerModal />
    </div>
  );
}
