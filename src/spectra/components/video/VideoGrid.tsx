"use client";

import { motion } from "framer-motion";
import type { Video } from "@/spectra/types";
import { cn } from "@/spectra/lib/utils";
import { VideoCard } from "./VideoCard";

interface VideoGridProps {
  videos: Video[];
  showCategory?: boolean;
  ranked?: boolean;
  className?: string;
}

export function VideoGrid({ videos, showCategory = true, ranked = false, className }: VideoGridProps) {
  const playlist = videos.map((v) => v.id);
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 2xl:grid-cols-5",
        className
      )}
    >
      {videos.map((video, i) => (
        <motion.div
          key={video.id}
          layout
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(i * 0.04, 0.4), duration: 0.4 }}
        >
          <VideoCard video={video} playlist={playlist} showCategory={showCategory} rank={ranked ? i + 1 : undefined} />
        </motion.div>
      ))}
    </div>
  );
}
