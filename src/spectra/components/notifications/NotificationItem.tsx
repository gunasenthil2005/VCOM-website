"use client";

import { Heart, MessageCircle, UserPlus, Video as VideoIcon } from "lucide-react";
import type { AppNotification } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { getCreator, getVideo } from "@/spectra/lib/data";
import { cn, timeAgo } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { FollowButton } from "@/spectra/components/creator/FollowButton";

const TYPE_ICON = {
  like: { icon: Heart, className: "bg-hot-pink" },
  follow: { icon: UserPlus, className: "bg-accent" },
  comment: { icon: MessageCircle, className: "bg-electric-blue" },
  upload: { icon: VideoIcon, className: "bg-emerald-500" },
} as const;

interface Props {
  notification: AppNotification;
  compact?: boolean;
  onNavigate?: () => void;
}

export function NotificationItem({ notification: n, compact = false, onNavigate }: Props) {
  const { openVideo } = useApp();
  const creator = getCreator(n.creatorId);
  const video = n.videoId ? getVideo(n.videoId) : undefined;
  if (!creator) return null;
  const { icon: Icon, className } = TYPE_ICON[n.type];

  const handleClick = () => {
    if (video) {
      onNavigate?.();
      openVideo(video.id);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        "flex items-center gap-3 rounded-xl transition-colors hover:bg-white/[0.05]",
        compact ? "p-2" : "p-3 sm:p-4",
        video && "cursor-pointer"
      )}
    >
      <span className="relative">
        <Avatar src={creator.avatar} alt={creator.name} size={compact ? 38 : 46} />
        <span className={cn("absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-ink-900", className)}>
          <Icon className="h-2.5 w-2.5 fill-white text-white" />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-white/75", compact ? "text-xs" : "text-sm")}>
          <span className="font-semibold text-white">@{creator.username}</span> {n.text}
        </p>
        <p className="mt-0.5 text-[11px] text-white/40">{timeAgo(n.hoursAgo)}</p>
      </div>
      {video ? (
        <SmartImage src={video.thumbnail.replace("/540/960", "/120/160")} alt="" className={cn("shrink-0 rounded-lg object-cover", compact ? "h-11 w-8" : "h-14 w-10")} />
      ) : (
        n.type === "follow" && <FollowButton creatorId={creator.id} size="xs" />
      )}
    </div>
  );
}
