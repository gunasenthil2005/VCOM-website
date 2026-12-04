"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Eye, Flame, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { Video } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, getCreator } from "@/spectra/lib/data";
import { cn, formatCount, timeAgo } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { CategoryChip } from "@/spectra/components/ui/CategoryChip";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { FollowButton } from "@/spectra/components/creator/FollowButton";
import { LikeButton } from "./LikeButton";

const ROTATE_MS = 7000;

/** Large hero card that rotates through the top trending videos. */
export function FeaturedVideo({ videos }: { videos: Video[] }) {
  const { openVideo } = useApp();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || videos.length < 2) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % videos.length), ROTATE_MS);
    return () => clearTimeout(t);
  }, [index, paused, videos.length]);

  useEffect(() => setIndex(0), [videos]);

  const video = videos[index];
  if (!video) return null;
  const creator = getCreator(video.creatorId);
  const category = getCategory(video.categoryId);
  if (!creator || !category) return null;

  const playlist = videos.map((v) => v.id);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="border-gradient relative overflow-hidden rounded-[28px] bg-ink-850"
    >
      <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]">
        <AnimatePresence mode="sync">
          <motion.div
            key={video.id}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <SmartImage
              src={video.thumbnail.replace("/540/960", "/1600/900")}
              alt=""
              fallbackFrom={category.from}
              fallbackTo={category.to}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 opacity-70 mix-blend-soft-light"
              style={{ backgroundImage: `linear-gradient(120deg, ${category.from}, transparent 50%, ${category.to})` }}
            />
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950/90 via-ink-950/30 to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={video.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="max-w-xl"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-[0_6px_24px_-6px_rgba(244,63,94,0.8)]">
                  <Flame className="h-3.5 w-3.5 fill-white" /> #{index + 1} Trending
                </span>
                <CategoryChip category={category} className="py-1 text-[11px]" />
              </div>

              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {video.title}
              </h1>

              <div className="mt-3 flex items-center gap-3 text-sm text-white/70">
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-4 w-4" /> {formatCount(video.views)} views
                </span>
                <span className="h-1 w-1 rounded-full bg-white/40" />
                <span>{timeAgo(video.hoursAgo)}</span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => openVideo(video.id, playlist)}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink-950 shadow-[0_10px_40px_-8px_rgba(255,255,255,0.5)]"
                >
                  <Play className="h-4 w-4 fill-ink-950" /> Watch now
                </motion.button>
                <LikeButton
                  videoId={video.id}
                  baseLikes={video.likes}
                  className="glass h-12 gap-2 rounded-full px-5 text-sm ring-1 ring-white/15"
                />
              </div>

              <div className="mt-6 flex items-center gap-3">
                <Avatar src={creator.avatar} alt={creator.name} size={40} ring verified={creator.verified} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{creator.name}</p>
                  <p className="truncate text-xs text-white/55">
                    @{creator.username} · {formatCount(creator.followers)} followers
                  </p>
                </div>
                <FollowButton creatorId={creator.id} size="sm" className="ml-1" />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Rotation indicators */}
        {videos.length > 1 && (
          <div className="absolute right-5 top-5 flex gap-1.5 sm:bottom-8 sm:right-8 sm:top-auto">
            {videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                aria-label={`Show featured video ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-all duration-300",
                  i === index ? "w-10" : "w-4 hover:bg-white/50"
                )}
              >
                {i === index && (
                  <motion.span
                    key={`${v.id}-${paused}`}
                    initial={{ width: "0%" }}
                    animate={{ width: paused ? "0%" : "100%" }}
                    transition={{ duration: paused ? 0 : ROTATE_MS / 1000, ease: "linear" }}
                    className="absolute inset-y-0 left-0 bg-white"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
