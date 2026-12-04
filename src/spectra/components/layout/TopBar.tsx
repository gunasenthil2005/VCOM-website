"use client";

import Link from "next/link";
import { useCurrentUser } from "@/spectra/context/CurrentUser";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { SearchBar } from "@/spectra/components/search/SearchBar";
import { LogoMark } from "./Logo";
import { NotificationsMenu } from "./NotificationsMenu";

export function TopBar() {
  const { me } = useCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.05] bg-ink-950/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/home" className="md:hidden" aria-label="Home">
          <LogoMark size={36} />
        </Link>

        <SearchBar className="min-w-0 flex-1 md:max-w-xl" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <NotificationsMenu />
          <Link href="/profile" aria-label="Your profile" className="rounded-full transition hover:scale-105">
            <Avatar src={me.avatarUrl} alt={me.fullName} size={40} ring />
          </Link>
        </div>
      </div>
    </header>
  );
}
