"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client/api";

type State = "following" | "requested" | "none";

/**
 * Follow / Requested / Following, backed by /api/users/:id/follow.
 * Private accounts get a follow request; public accounts are followed at once.
 * Also lets you answer a pending request this person sent you.
 */
export function FollowButton({ userId, initial, isPrivate, incomingRequestId }: {
  userId: string; initial: State; isPrivate: boolean; incomingRequestId: string | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>(initial);
  const [incoming, setIncoming] = useState(incomingRequestId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    setBusy(true);
    setError(null);
    const r = await api<{ state: State }>(`/api/users/${userId}/follow`, { method: state === "none" ? "POST" : "DELETE" });
    setBusy(false);
    if (!r.ok) return setError(r.error.message);
    setState(r.data.state);
    router.refresh(); // counts and private posts
  };

  const respond = async (action: "accept" | "reject") => {
    setBusy(true);
    setError(null);
    const r = await api(`/api/follow-requests/${incoming}`, { body: { action } });
    setBusy(false);
    if (!r.ok) return setError(r.error.message);
    setIncoming(null);
    router.refresh();
  };

  return (
    <div className="flex flex-col items-end gap-2">
      {incoming && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--fg-muted)]">Wants to follow you</span>
          <Button size="sm" onClick={() => respond("accept")} disabled={busy}>Accept</Button>
          <Button size="sm" variant="secondary" onClick={() => respond("reject")} disabled={busy}>Reject</Button>
        </div>
      )}
      <Button size="sm" variant={state === "none" ? "primary" : "secondary"} onClick={toggle} loading={busy} aria-pressed={state !== "none"}>
        {state === "following" ? "Following" : state === "requested" ? "Requested" : isPrivate ? "Request to follow" : "Follow"}
      </Button>
      {state === "requested" && <p className="text-xs text-[var(--fg-muted)]">Waiting for approval. Select again to withdraw.</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
