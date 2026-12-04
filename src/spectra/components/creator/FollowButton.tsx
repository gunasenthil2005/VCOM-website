"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { useApp } from "@/spectra/context/AppProvider";
import { cn } from "@/spectra/lib/utils";

interface FollowButtonProps {
  creatorId: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const sizeClass = {
  xs: "h-6 px-2.5 text-[11px]",
  sm: "h-8 px-3.5 text-xs",
  md: "h-10 px-5 text-sm",
};

export function FollowButton({ creatorId, size = "sm", className }: FollowButtonProps) {
  const { isFollowing, toggleFollow } = useApp();
  const following = isFollowing(creatorId);

  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.94 }}
      aria-pressed={following}
      onClick={(e) => {
        e.stopPropagation();
        toggleFollow(creatorId);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full font-bold transition-colors duration-200",
        sizeClass[size],
        following
          ? "bg-white/[0.08] text-white/80 ring-1 ring-white/15 hover:bg-white/[0.12]"
          : "bg-brand text-white shadow-[0_6px_20px_-6px_rgba(155,92,255,0.8)]",
        className
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={following ? "following" : "follow"}
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -12, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="inline-flex items-center gap-1"
        >
          {following ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {following ? "Following" : "Follow"}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
