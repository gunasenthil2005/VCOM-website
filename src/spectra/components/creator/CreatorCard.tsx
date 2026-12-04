"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { Creator } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, videos } from "@/spectra/lib/data";
import { formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { FollowButton } from "./FollowButton";

export function CreatorCard({ creator }: { creator: Creator }) {
  const { openVideo } = useApp();
  const category = getCategory(creator.categoryId);
  const latest = videos.filter((v) => v.creatorId === creator.id).slice(0, 3);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="border-gradient relative flex w-60 shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-ink-850 sm:w-64"
    >
      {/* Mini collage of their latest uploads */}
      <div className="grid h-24 grid-cols-3 gap-0.5">
        {latest.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-label={`Play ${v.title}`}
            onClick={() => openVideo(v.id, latest.map((x) => x.id))}
            className="relative overflow-hidden"
          >
            <SmartImage
              src={v.thumbnail.replace("/540/960", "/240/240")}
              alt=""
              fallbackFrom={category?.from}
              fallbackTo={category?.to}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
            />
          </button>
        ))}
      </div>
      <div className="relative -mt-7 flex flex-1 flex-col items-center px-4 pb-4 text-center">
        <Avatar src={creator.avatar} alt={creator.name} size={56} ring verified={creator.verified} />
        <p className="mt-2 font-display text-sm font-semibold text-white">{creator.name}</p>
        <p className="text-xs text-white/50">@{creator.username}</p>
        {creator.isRising && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-soft ring-1 ring-accent/30">
            <Sparkles className="h-3 w-3" /> Rising
          </span>
        )}
        <p className="mt-2 line-clamp-2 text-xs text-white/60">{creator.bio}</p>
        <div className="mt-3 flex w-full items-center justify-between gap-2">
          <div className="text-left">
            <p className="text-sm font-bold tabular-nums text-white">{formatCount(creator.followers)}</p>
            <p className="text-[10px] uppercase tracking-wide text-white/40">{category?.name}</p>
          </div>
          <FollowButton creatorId={creator.id} size="sm" />
        </div>
      </div>
    </motion.div>
  );
}
