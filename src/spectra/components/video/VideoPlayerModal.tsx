"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, ChevronDown, ChevronUp, MessageCircle, Pause, Play, Share2, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, getCreator, getVideo } from "@/spectra/lib/data";
import { cn, formatCount, timeAgo } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { CategoryChip } from "@/spectra/components/ui/CategoryChip";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { FollowButton } from "@/spectra/components/creator/FollowButton";
import { LikeButton } from "./LikeButton";

/** Full-screen vertical player. Mounted once in the app shell; opened via useApp().openVideo(). */
export function VideoPlayerModal() {
  const { player, closeVideo, setPlayerVideo } = useApp();
  const video = player ? getVideo(player.videoId) : undefined;
  const index = player && video ? player.playlist.indexOf(video.id) : -1;
  const hasPrev = index > 0;
  const hasNext = player ? index >= 0 && index < player.playlist.length - 1 : false;

  const go = useCallback(
    (dir: 1 | -1) => {
      if (!player) return;
      const next = player.playlist[index + dir];
      if (next) setPlayerVideo(next);
    },
    [player, index, setPlayerVideo]
  );

  // Keyboard controls + scroll lock
  useEffect(() => {
    if (!player) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeVideo();
      if (e.key === "ArrowDown" || e.key === "ArrowRight") go(1);
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [player, closeVideo, go]);

  return (
    <AnimatePresence>
      {player && video && (
        <motion.div
          key="player"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-xl"
          onClick={closeVideo}
          role="dialog"
          aria-modal="true"
          aria-label={video.title}
        >
          {/* Ambient glow from the thumbnail */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <SmartImage src={video.thumbnail} alt="" className="h-full w-full scale-125 object-cover opacity-25 blur-3xl" />
          </div>

          <button
            type="button"
            aria-label="Close player"
            onClick={closeVideo}
            className="glass absolute right-4 top-4 z-20 grid h-11 w-11 place-items-center rounded-full text-white ring-1 ring-white/15 transition hover:ring-white/40"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Up / down navigation (desktop) */}
          <div className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex">
            <NavButton label="Previous video" disabled={!hasPrev} onClick={() => go(-1)}>
              <ChevronUp className="h-5 w-5" />
            </NavButton>
            <NavButton label="Next video" disabled={!hasNext} onClick={() => go(1)}>
              <ChevronDown className="h-5 w-5" />
            </NavButton>
          </div>

          <motion.div
            initial={{ scale: 0.92, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex h-full w-full items-center justify-center gap-4 sm:h-auto sm:w-auto"
          >
            <AnimatePresence mode="wait">
              <PlayerStage key={video.id} videoId={video.id} onSwipe={go} />
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NavButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="glass grid h-11 w-11 place-items-center rounded-full text-white ring-1 ring-white/15 transition hover:ring-accent/60 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** One video: re-mounted per video so playback state resets cleanly. */
function PlayerStage({ videoId, onSwipe }: { videoId: string; onSwipe: (dir: 1 | -1) => void }) {
  const video = getVideo(videoId)!;
  const creator = getCreator(video.creatorId)!;
  const category = getCategory(video.categoryId)!;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const togglePlay = () => {
    const el = ref.current;
    if (!el || failed) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1600);
  };

  const share = async () => {
    const url = `${window.location.origin}/explore?q=${encodeURIComponent(video.title)}`;
    try {
      await navigator.clipboard.writeText(url);
      flash("Link copied");
    } catch {
      flash("Sharing coming soon");
    }
  };

  const actions = (
    <>
      <LikeButton videoId={video.id} baseLikes={video.likes} layout="stack" />
      <StackAction label={formatCount(video.comments)} onClick={() => flash("Comments coming soon")}>
        <MessageCircle className="h-6 w-6" />
      </StackAction>
      <StackAction
        label={saved ? "Saved" : "Save"}
        active={saved}
        onClick={() => {
          setSaved((s) => !s);
          flash(saved ? "Removed from saved" : "Saved to collection");
        }}
      >
        <Bookmark className={cn("h-6 w-6", saved && "fill-current")} />
      </StackAction>
      <StackAction label="Share" onClick={share}>
        <Share2 className="h-6 w-6" />
      </StackAction>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -40 }}
      transition={{ duration: 0.3 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.25}
      onDragEnd={(_, info) => {
        if (info.offset.y < -80) onSwipe(1);
        else if (info.offset.y > 80) onSwipe(-1);
      }}
      className="flex h-full w-full touch-pan-x items-end gap-4 sm:h-auto sm:w-auto"
    >
      {/* Video frame */}
      <div className="relative h-full w-full overflow-hidden bg-black sm:aspect-[9/16] sm:h-[86vh] sm:w-auto sm:rounded-[28px] sm:glow-ring">
        {!failed ? (
          <video
            ref={ref}
            src={video.src}
            poster={video.thumbnail}
            autoPlay
            loop
            muted={muted}
            playsInline
            onError={() => setFailed(true)}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration) setProgress(el.currentTime / el.duration);
            }}
            onClick={togglePlay}
            className="h-full w-full cursor-pointer object-cover"
          />
        ) : (
          <div className="relative h-full w-full">
            <SmartImage src={video.thumbnail} alt="" fallbackFrom={category.from} fallbackTo={category.to} className="h-full w-full object-cover" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="glass rounded-full px-4 py-2 text-xs text-white/80 ring-1 ring-white/15">Preview unavailable offline</span>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40" />

        {/* Paused indicator */}
        <AnimatePresence>
          {!playing && !failed && (
            <motion.button
              type="button"
              aria-label="Play"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.3, opacity: 0 }}
              onClick={togglePlay}
              className="absolute inset-0 m-auto grid h-20 w-20 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur-md"
            >
              <Play className="ml-1 h-9 w-9 fill-white text-white" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Top controls */}
        <div className="absolute left-4 right-16 top-4 flex items-center gap-2 sm:right-4">
          <CategoryChip category={category} className="py-1" />
          <div className="ml-auto flex gap-2">
            <IconPill label={playing ? "Pause" : "Play"} onClick={togglePlay}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </IconPill>
            <IconPill label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </IconPill>
          </div>
        </div>

        {/* Mobile side actions */}
        <div className="absolute bottom-28 right-3 flex flex-col items-center gap-4 sm:hidden">
          {actions}
        </div>

        {/* Info */}
        <div className="absolute inset-x-4 bottom-5 pr-14 sm:pr-0">
          <div className="flex items-center gap-2.5">
            <Avatar src={creator.avatar} alt={creator.name} size={38} ring verified={creator.verified} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{creator.name}</p>
              <p className="truncate text-xs text-white/60">@{creator.username}</p>
            </div>
            <FollowButton creatorId={creator.id} size="xs" className="ml-1" />
          </div>
          <p className="mt-3 text-[15px] font-semibold leading-snug text-white">{video.title}</p>
          <p className="mt-1 text-xs text-white/55">
            {formatCount(video.views)} views · {timeAgo(video.hoursAgo)}
          </p>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass absolute inset-x-0 top-16 mx-auto w-max rounded-full px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/15"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop side actions */}
      <div className="hidden flex-col items-center gap-5 pb-4 sm:flex">
        {actions}
      </div>
    </motion.div>
  );
}

function IconPill({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-black/60"
    >
      {children}
    </button>
  );
}

function StackAction({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors", active ? "text-accent-soft" : "text-white/80 hover:text-white")}
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10 ring-1 ring-white/10 backdrop-blur-md transition hover:bg-white/15">
        {children}
      </span>
      {label}
    </button>
  );
}
