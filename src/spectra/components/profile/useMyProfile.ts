"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useCurrentUser } from "@/spectra/context/CurrentUser";
import type { MyProfile } from "@/services/profile";

export type { MyProfile };

/** Loads GET /api/me (own account only) and keeps the shared current-user context in sync. */
export function useMyProfile() {
  const { setMe } = useCurrentUser();
  const [data, setData] = useState<MyProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback(
    (p: MyProfile) => {
      setData(p);
      setMe({ id: p.id, username: p.username, fullName: p.fullName, avatarUrl: p.avatarUrl });
    },
    [setMe],
  );

  const reload = useCallback(async () => {
    const r = await api<MyProfile>("/api/me");
    if (r.ok) {
      apply(r.data);
      setError(null);
    } else if (r.error.code === "unauthenticated") {
      window.location.replace("/auth/login");
    } else {
      setError(r.error.message);
    }
  }, [apply]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload, apply };
}

export const EVENT_LABELS: Record<string, string> = {
  account_activated: "Account created",
  password_set: "Password created",
  password_changed: "Password changed",
  password_reset: "Password reset",
  login_success: "Signed in",
  logout: "Signed out",
  logout_all: "Signed out of all devices",
  session_revoked: "Signed out a device",
  suspicious_login: "Sign-in from a new network",
  profile_updated: "Profile details updated",
  username_changed: "Username changed",
  avatar_updated: "Profile picture changed",
  preferences_updated: "Settings updated",
  account_restored: "Account restored",
};

export function formatDateTime(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
