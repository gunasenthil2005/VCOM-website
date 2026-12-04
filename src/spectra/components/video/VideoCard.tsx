"use client";

import { motion } from "framer-motion";
import { Eye, Flame, Play } from "lucide-react";
import type { Video } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, getCreator } from "@/spectra/lib/data";
import { cn, formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { CategoryChip } from "@/spectra/components/ui/CategoryChip";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { LikeButton } from "./LikeButton";

interface VideoCardProps {
  video: Video;
  /** Ids the player should step through when opened from this card */
  playlist?: string[];
  showCategory?: boolean;
  /** Rank badge for "popular" grids */
  rank?: number;
  className?: string;
}

export function VideoCard({ video, playlist, showCategory = true, rank, className }: VideoCardProps) {
  const { openVideo } = useApp();
  const creator = getCreator(video.creatorId);
  const category = getCategory(video.categoryId);
  if (!creator || !category) return null;

  const open = () => openVideo(video.id, playlist);

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={cn("group relative flex flex-col", className)}
    >
      {/* Thumbnail */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Play ${video.title}`}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        className="relative aspect-[9/14] cursor-pointer overflow-hidden rounded-2xl bg-ink-800 ring-1 ring-white/[0.06] transition-shadow duration-300 group-hover:shadow-[0_0_0_1px_rgba(155,92,255,0.55),0_18px_50px_-14px_rgba(155,92,255,0.55)]"
      >
        <SmartImage
          src={video.thumbnail}
          alt=""
          fallbackFrom={category.from}
          fallbackTo={category.to}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
        />
        {/* Category tint keeps generic placeholder photos on-theme */}
        <div
          className="absolute inset-0 mix-blend-soft-light opacity-60"
          style={{ backgroundImage: `linear-gradient(160deg, ${category.from}, transparent 55%, ${category.to})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/30" />

        {/* Top badges */}
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          {showCategory ? <CategoryChip category={category} /> : <span />}
          <span className="rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white/90 backdrop-blur">
            {video.duration}
          </span>
        </div>
        {rank !== undefined && (
          <span className="absolute bottom-14 left-2.5 font-display text-5xl font-extrabold leading-none text-white/90 [text-shadow:0_4px_24px_rgba(155,92,255,0.8)]">
            {rank}
          </span>
        )}
        {video.trending && rank === undefined && (
          <span className="absolute left-2.5 top-9 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur">
            <Flame className="h-3 w-3 fill-amber-400 text-amber-400" /> Trending
          </span>
        )}

        {/* Play button on hover */}
        <div className="absolute inset-0 grid place-items-center">
          <span className="grid h-14 w-14 scale-75 place-items-center rounded-full bg-white/15 opacity-0 ring-1 ring-white/30 backdrop-blur-md transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
            <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
          </span>
        </div>

        {/* Bottom stats */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between text-white">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/85">
            <Eye className="h-3.5 w-3.5" />
            <span className="tabular-nums">{formatCount(video.views)}</span>
          </span>
          <LikeButton videoId={video.id} baseLikes={video.likes} className="rounded-full bg-black/40 px-2 py-1 backdrop-blur" />
        </div>
      </div>

      {/* Meta */}
      <div className="mt-2.5 flex gap-2.5 px-0.5">
        <Avatar src={creator.avatar} alt={creator.name} size={30} verified={creator.verified} className="mt-0.5" />
        <div className="min-w-0">
          <h3
            onClick={open}
            className="line-clamp-2 cursor-pointer text-[13px] font-semibold leading-snug text-white/95 transition-colors group-hover:text-white sm:text-sm"
          >
            {video.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-white/50">@{creator.username}</p>
        </div>
      </div>
    </motion.article>
  );
}
