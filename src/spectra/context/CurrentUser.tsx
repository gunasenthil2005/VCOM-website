"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * The signed-in VCOM account (from MongoDB via the server layout). Replaces the
 * prototype's hardcoded demo user. Edits (name, username, picture) call setMe,
 * so the top bar, greeting and profile update immediately.
 */
export type CurrentUser = { id: string; username: string; fullName: string; avatarUrl: string };

const Ctx = createContext<{ me: CurrentUser; setMe: (m: CurrentUser) => void } | null>(null);

export function CurrentUserProvider({ initial, children }: { initial: CurrentUser; children: ReactNode }) {
  const [me, setMeState] = useState(initial);
  const setMe = useCallback((m: CurrentUser) => setMeState(m), []);
  const value = useMemo(() => ({ me, setMe }), [me, setMe]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCurrentUser() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCurrentUser must be used inside <CurrentUserProvider>");
  return ctx;
}

/** Ends the session on the server (recorded as a logout) and goes to the login page. */
export async function logout(all = false) {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-VCOM-Request": "1" },
      body: JSON.stringify({ all }),
    });
  } finally {
    // Full navigation: drops all in-memory state and re-checks the session server-side.
    window.location.replace("/auth/login");
  }
}
