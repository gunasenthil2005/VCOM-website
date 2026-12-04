"use client";

import { Activity, Copy, Heart, Laptop, LogOut, PencilLine, Settings, SlidersHorizontal, Users, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { logout, useCurrentUser } from "@/spectra/context/CurrentUser";
import { getCategory, getCreator, getVideo } from "@/spectra/lib/data";
import { cn, formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { EmptyState } from "@/spectra/components/ui/EmptyState";
import { FollowButton } from "@/spectra/components/creator/FollowButton";
import { VideoGrid } from "@/spectra/components/video/VideoGrid";
import { AvatarUploader } from "@/spectra/components/profile/AvatarUploader";
import { EditProfileForm } from "@/spectra/components/profile/EditProfileForm";
import { AccountOverview, ActivityTimeline, DeviceSessions } from "@/spectra/components/profile/AccountActivity";
import { useMyProfile } from "@/spectra/components/profile/useMyProfile";

type Tab = "liked" | "following" | "activity" | "devices";

export default function ProfilePage() {
  const { interests, likedIds, followingIds } = useApp();
  const { me } = useCurrentUser();
  const { data: profile, error, reload, apply } = useMyProfile();
  const [tab, setTab] = useState<Tab>("liked");
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const liked = useMemo(() => likedIds.map(getVideo).filter((v) => v !== undefined), [likedIds]);
  const following = useMemo(() => followingIds.map(getCreator).filter((c) => c !== undefined), [followingIds]);

  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setEditing(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(me.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard blocked */ }
  }

  return (
    <div className="space-y-8">
      {/* Header card */}
      <section className="border-gradient relative overflow-hidden rounded-[28px] bg-ink-850/80 p-6 sm:p-8">
        <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/25 blur-[80px]" />
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-6 sm:flex-row sm:items-center">
          <AvatarUploader size={96} onChanged={reload} />
          <div className="min-w-0 flex-1">
            <button type="button" onClick={() => setEditing(true)} className="group block text-left" title="Edit name">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {me.fullName} <PencilLine className="inline h-4 w-4 text-white/30 transition group-hover:text-white/70" />
              </h1>
            </button>
            <button type="button" onClick={() => setEditing(true)} className="text-sm text-white/50 hover:text-white/80" title="Edit username">
              @{me.username}
            </button>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-white/35">
              User ID <span className="break-all font-mono text-white/50">{me.id}</span>
              <button type="button" onClick={copyId} aria-label="Copy user ID" className="rounded p-0.5 hover:text-white/70">
                <Copy className="h-3 w-3" />
              </button>
              {copied && <span className="text-emerald-300">Copied</span>}
            </p>
            {profile?.bio && <p className="mt-2 max-w-xl text-sm text-white/70">{profile.bio}</p>}
            <div className="mt-4 flex gap-6">
              <Stat value={profile ? formatCount(profile.stats.followers) : "–"} label="Followers" />
              <Stat value={profile ? formatCount(profile.stats.following) : "–"} label="Following" />
              <Stat value={profile ? formatCount(profile.stats.posts) : "–"} label="Posts" />
            </div>
          </div>
          </div>
          <div className="flex flex-wrap gap-2 xl:shrink-0 xl:justify-end">
            <button type="button" onClick={() => setEditing(true)} disabled={!profile}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50">
              <PencilLine className="h-4 w-4" /> Edit profile
            </button>
            <Link href="/interests" className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/80 ring-1 ring-white/10 hover:text-white">
              <SlidersHorizontal className="h-4 w-4" /> <span className="hidden sm:inline">Edit interests</span>
            </Link>
            <Link href="/account" className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/80 ring-1 ring-white/10 hover:text-white">
              <Settings className="h-4 w-4" /> <span className="hidden sm:inline">Settings</span>
            </Link>
            <button type="button" onClick={() => logout()} className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/70 ring-1 ring-white/10 hover:text-white">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Log out</span>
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

      {error && <p role="alert" className="rounded-2xl bg-hot-pink/10 px-4 py-3 text-sm font-semibold text-hot-pink">{error}</p>}
      {profile ? <AccountOverview p={profile} /> : <div className="skeleton h-20 rounded-2xl" />}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-white/[0.06] scrollbar-none">
        {(
          [
            { id: "liked", label: "Liked videos", icon: Heart },
            { id: "following", label: "Following", icon: Users },
            { id: "activity", label: "Account activity", icon: Activity },
            { id: "devices", label: "Devices", icon: Laptop },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn("relative -mb-px inline-flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition", tab === id ? "border-b-2 border-accent text-white" : "text-white/50 hover:text-white")}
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

      {tab === "activity" && (profile ? <ActivityTimeline p={profile} /> : <div className="skeleton h-40 rounded-2xl" />)}
      {tab === "devices" && (profile ? <DeviceSessions p={profile} onChanged={reload} /> : <div className="skeleton h-24 rounded-2xl" />)}

      {editing && profile && (
        <div role="dialog" aria-modal="true" aria-labelledby="edit-title" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setEditing(false)}>
          <div className="glass w-full max-w-md rounded-[28px] p-6 ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 id="edit-title" className="font-display text-xl font-bold text-white">Edit profile</h2>
              <button type="button" onClick={() => setEditing(false)} aria-label="Close" className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <EditProfileForm profile={profile} onCancel={() => setEditing(false)} onSaved={(p) => { apply(p); setEditing(false); }} />
          </div>
        </div>
      )}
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
