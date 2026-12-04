"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import type { Category, Video } from "@/spectra/types";
import { SectionHeader } from "@/spectra/components/ui/SectionHeader";
import { VideoCard } from "./VideoCard";

interface CategoryRowProps {
  /** Pass a category for a themed header, or title/subtitle for a generic row */
  category?: Category;
  title?: string;
  subtitle?: string;
  videos: Video[];
  href?: string;
  showCategory?: boolean;
}

/** Horizontally scrolling section of video cards with desktop arrow controls. */
export function CategoryRow({ category, title, subtitle, videos, href, showCategory = false }: CategoryRowProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const playlist = videos.map((v) => v.id);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative"
    >
      <SectionHeader
        title={category?.name ?? title ?? ""}
        subtitle={subtitle ?? category?.tagline}
        icon={category?.icon}
        from={category?.from}
        to={category?.to}
        href={href}
      />

      <div className="group/row relative">
        <div
          ref={scroller}
          className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:px-0"
        >
          {videos.map((video, i) => (
            <motion.div
              key={video.id}
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(i * 0.05, 0.3), duration: 0.4 }}
              className="w-[42vw] shrink-0 snap-start sm:w-48 lg:w-52 xl:w-56"
            >
              <VideoCard video={video} playlist={playlist} showCategory={showCategory} />
            </motion.div>
          ))}
        </div>

        {/* Desktop arrows */}
        <ArrowButton side="left" onClick={() => scrollBy(-1)} />
        <ArrowButton side="right" onClick={() => scrollBy(1)} />
      </div>
    </motion.section>
  );
}

function ArrowButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === "left" ? "Scroll left" : "Scroll right"}
      onClick={onClick}
      className={`glass absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-white opacity-0 ring-1 ring-white/15 transition hover:ring-accent/60 group-hover/row:opacity-100 lg:grid ${
        side === "left" ? "-left-4" : "-right-4"
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
