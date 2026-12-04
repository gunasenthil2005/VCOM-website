"use client";

import { Heart, MessageCircle, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { NotificationView } from "@/services/notifications";
import { useCurrentUser } from "@/spectra/context/CurrentUser";
import { cn } from "@/spectra/lib/utils";
import { fullTimestamp, relativeLabel, timeLabel } from "@/spectra/lib/notificationTime";
import { Avatar } from "@/spectra/components/ui/Avatar";

const TYPE_ICON = {
  like: { icon: Heart, className: "bg-hot-pink" },
  follow: { icon: UserPlus, className: "bg-accent" },
  follow_request: { icon: UserPlus, className: "bg-accent" },
  follow_accepted: { icon: UserPlus, className: "bg-accent" },
  comment: { icon: MessageCircle, className: "bg-electric-blue" },
  reply: { icon: MessageCircle, className: "bg-electric-blue" },
  mention: { icon: MessageCircle, className: "bg-electric-blue" },
} as const;

const pill = {
  xs: "h-6 px-2.5 text-[11px]",
  sm: "h-8 px-3.5 text-xs",
};

async function send(path: string, method: "POST" | "DELETE", body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: { Accept: "application/json", "X-VCOM-Request": "1", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!json?.ok) throw new Error(json?.error?.message ?? "Something went wrong. Please try again.");
  return json.data;
}

interface Props {
  notification: NotificationView;
  compact?: boolean;
  onNavigate?: () => void;
  onChange?: (next: NotificationView) => void;
}

export function NotificationItem({ notification: n, compact = false, onNavigate, onChange }: Props) {
  const { me } = useCurrentUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { icon: Icon, className } = TYPE_ICON[n.type];
  const created = new Date(n.createdAt);
  const relative = relativeLabel(created);
  const size = compact ? "xs" : "sm";

  const run = async (fn: () => Promise<Partial<NotificationView>>) => {
    setBusy(true);
    setError(null);
    try {
      onChange?.({ ...n, ...(await fn()) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const respond = (action: "accept" | "reject") =>
    run(async () => {
      const r = await send(`/api/follow-requests/${n.request!.id}`, "POST", { action });
      return { request: { id: n.request!.id, status: r.status }, relationship: r.relationship, read: true };
    });

  const toggleFollow = () =>
    run(async () => {
      const following = n.relationship === "following" || n.relationship === "requested";
      const r = await send(`/api/users/${n.actor.id}/follow`, following ? "DELETE" : "POST");
      return { relationship: r.state };
    });

  const profileHref = `/profile/${encodeURIComponent(n.actor.username)}`;
  const postHref = n.postId ? `/profile/${encodeURIComponent(me.username)}` : null;
  const status = n.request?.status;

  let action: React.ReactNode = null;
  if (n.type === "follow_request" && status === "pending") {
    action = (
      <div className="flex shrink-0 gap-1.5">
        <button type="button" disabled={busy} onClick={() => respond("accept")}
          className={cn("inline-flex items-center justify-center rounded-full bg-brand font-bold text-white shadow-[0_6px_20px_-6px_rgba(155,92,255,0.8)] disabled:opacity-50", pill[size])}>
          Accept
        </button>
        <button type="button" disabled={busy} onClick={() => respond("reject")}
          className={cn("inline-flex items-center justify-center rounded-full bg-white/[0.08] font-bold text-white/80 ring-1 ring-white/15 hover:bg-white/[0.12] disabled:opacity-50", pill[size])}>
          Reject
        </button>
      </div>
    );
  } else if (n.type === "follow_request" && status && status !== "accepted") {
    action = (
      <span className={cn("inline-flex shrink-0 items-center rounded-full bg-white/[0.05] font-semibold text-white/45 ring-1 ring-white/10", pill.xs)}>
        {status === "rejected" ? "Rejected" : "Withdrawn"}
      </span>
    );
  } else if ((n.type === "follow" || n.type === "follow_accepted" || status === "accepted") && n.relationship !== "self") {
    const following = n.relationship === "following";
    const requested = n.relationship === "requested";
    action = (
      <div className="flex shrink-0 items-center gap-1.5">
        {status === "accepted" && !compact && <span className="text-[11px] font-semibold text-emerald-300/80">Accepted</span>}
        <button type="button" disabled={busy} onClick={toggleFollow} aria-pressed={following || requested}
          className={cn(
            "inline-flex items-center justify-center rounded-full font-bold transition-colors duration-200 disabled:opacity-50",
            pill[size],
            following || requested
              ? "bg-white/[0.08] text-white/80 ring-1 ring-white/15 hover:bg-white/[0.12]"
              : "bg-brand text-white shadow-[0_6px_20px_-6px_rgba(155,92,255,0.8)]",
          )}>
          {following ? "Following" : requested ? "Requested" : n.type === "follow_accepted" ? "Follow" : "Follow back"}
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-3 rounded-xl transition-colors hover:bg-white/[0.05]", compact ? "p-2" : "p-3 sm:p-4")}>
      <Link href={profileHref} onClick={onNavigate} className="relative shrink-0" aria-label={`@${n.actor.username}'s profile`}>
        {n.actor.avatarUrl ? (
          <Avatar src={n.actor.avatarUrl} alt={n.actor.name} size={compact ? 38 : 46} />
        ) : (
          // No uploaded picture: keep the space and alignment, show no image.
          <span aria-hidden className="block rounded-full bg-ink-700 ring-1 ring-white/[0.08]" style={{ width: compact ? 38 : 46, height: compact ? 38 : 46 }} />
        )}
        <span className={cn("absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-ink-900", className)}>
          <Icon className="h-2.5 w-2.5 fill-white text-white" />
        </span>
      </Link>
      <div className="min-w-0 flex-1">
        <p className={cn("text-white/75", compact ? "text-xs" : "text-sm")}>
          <Link href={profileHref} onClick={onNavigate} className="font-semibold text-white hover:underline">@{n.actor.username}</Link>{" "}
          {postHref ? <Link href={postHref} onClick={onNavigate} className="hover:text-white">{n.message}</Link> : n.message}
        </p>
        {n.preview && (
          <p className={cn("mt-0.5 truncate text-white/50", compact ? "text-[11px]" : "text-xs")}>“{n.preview}”</p>
        )}
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/40">
          {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="New" />}
          <time dateTime={n.createdAt} title={fullTimestamp(created)}>
            {compact && !relative
              ? created.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
              : `${timeLabel(created)}${relative ? ` · ${relative}` : ""}`}
          </time>
        </p>
        {error && <p role="alert" className="mt-1 text-[11px] text-pink-300">{error}</p>}
      </div>
      {action}
    </div>
  );
}
