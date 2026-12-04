"use client";

import { Heart, LogOut, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { CURRENT_USER } from "@/spectra/lib/brand";
import { getCategory, getCreator, getVideo } from "@/spectra/lib/data";
import { STORAGE_KEYS } from "@/spectra/lib/storage";
import { cn, formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { EmptyState } from "@/spectra/components/ui/EmptyState";
import { FollowButton } from "@/spectra/components/creator/FollowButton";
import { VideoGrid } from "@/spectra/components/video/VideoGrid";

export default function ProfilePage() {
  const { interests, likedIds, followingIds } = useApp();
  const [tab, setTab] = useState<"liked" | "following">("liked");

  const liked = useMemo(() => likedIds.map(getVideo).filter((v) => v !== undefined), [likedIds]);
  const following = useMemo(() => followingIds.map(getCreator).filter((c) => c !== undefined), [followingIds]);

  /** Demo helper: wipe local data and restart onboarding. */
  const resetDemo = () => {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    window.location.href = "/interests";
  };

  return (
    <div className="space-y-8">
      {/* Header card */}
      <section className="border-gradient relative overflow-hidden rounded-[28px] bg-ink-850/80 p-6 sm:p-8">
        <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/25 blur-[80px]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar src={CURRENT_USER.avatar} alt={CURRENT_USER.name} size={96} ring />
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{CURRENT_USER.name}</h1>
            <p className="text-sm text-white/50">@{CURRENT_USER.username}</p>
            <div className="mt-4 flex gap-6">
              <Stat value={formatCount(followingIds.length)} label="Following" />
              <Stat value="1.2K" label="Followers" />
              <Stat value={formatCount(likedIds.length)} label="Liked" />
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/interests" className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4" /> Edit interests
            </Link>
            <button type="button" onClick={resetDemo} title="Reset demo data" className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/70 ring-1 ring-white/10 hover:text-white">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Reset demo</span>
            </button>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap gap-2">
          {interests.map((id) => {
            const c = getCategory(id);
            if (!c) return null;
            const Icon = c.icon;
            return (
              <Link key={id} href={`/category/${id}`} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white" style={{ backgroundImage: `linear-gradient(120deg, ${c.from}aa, ${c.to}77)` }}>
                <Icon className="h-3.5 w-3.5" /> {c.name}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/[0.06]">
        {(
          [
            { id: "liked", label: "Liked videos", icon: Heart },
            { id: "following", label: "Following", icon: Users },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn("relative -mb-px inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition", tab === id ? "border-b-2 border-accent text-white" : "text-white/50 hover:text-white")}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "liked" &&
        (liked.length ? (
          <VideoGrid videos={liked} />
        ) : (
          <EmptyState icon={Heart} title="No liked videos yet" description="Tap the heart on any video and it'll be saved here." />
        ))}

      {tab === "following" &&
        (following.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {following.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-ink-850/70 p-4 ring-1 ring-white/[0.06]">
                <Avatar src={c.avatar} alt={c.name} size={48} verified={c.verified} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">{c.name}</p>
                  <p className="truncate text-xs text-white/45">@{c.username} · {formatCount(c.followers)} followers</p>
                </div>
                <FollowButton creatorId={c.id} size="sm" />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Users} title="Not following anyone yet" description="Find creators on Explore and follow them to fill your Following feed." />
        ))}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-lg font-bold tabular-nums text-white">{value}</p>
      <p className="text-xs text-white/45">{label}</p>
    </div>
  );
}
