"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CategoryId } from "@/spectra/types";
import { isCategoryId } from "@/spectra/lib/data";
import { readJSON, STORAGE_KEYS, writeJSON } from "@/spectra/lib/storage";

interface PlayerState {
  videoId: string;
  /** Ordered ids the player can step through with next / previous */
  playlist: string[];
}

interface AppContextValue {
  /** false until localStorage has been read on the client */
  ready: boolean;

  interests: CategoryId[];
  setInterests: (ids: CategoryId[]) => void;

  isLiked: (videoId: string) => boolean;
  toggleLike: (videoId: string) => void;
  likedIds: string[];

  isFollowing: (creatorId: string) => boolean;
  toggleFollow: (creatorId: string) => void;
  followingIds: string[];

  player: PlayerState | null;
  openVideo: (videoId: string, playlist?: string[]) => void;
  setPlayerVideo: (videoId: string) => void;
  closeVideo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

/** Seed a couple of follows so the "Following" tab isn't empty on first demo. */
const DEFAULT_FOLLOWING = ["c2", "c9"];

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [interests, setInterestsState] = useState<CategoryId[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [player, setPlayer] = useState<PlayerState | null>(null);

  // Hydrate from localStorage once on the client.
  useEffect(() => {
    const stored = readJSON<string[]>(STORAGE_KEYS.interests, []);
    setInterestsState(stored.filter(isCategoryId));
    setLikedIds(readJSON<string[]>(STORAGE_KEYS.likes, []));
    setFollowingIds(readJSON<string[]>(STORAGE_KEYS.following, DEFAULT_FOLLOWING));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeJSON(STORAGE_KEYS.likes, likedIds);
  }, [likedIds, ready]);

  useEffect(() => {
    if (ready) writeJSON(STORAGE_KEYS.following, followingIds);
  }, [followingIds, ready]);

  const setInterests = useCallback((ids: CategoryId[]) => {
    setInterestsState(ids);
    writeJSON(STORAGE_KEYS.interests, ids);
  }, []);

  const likedSet = useMemo(() => new Set(likedIds), [likedIds]);
  const followingSet = useMemo(() => new Set(followingIds), [followingIds]);

  const toggleLike = useCallback((id: string) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleFollow = useCallback((id: string) => {
    setFollowingIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const openVideo = useCallback((videoId: string, playlist?: string[]) => {
    setPlayer({ videoId, playlist: playlist && playlist.length ? playlist : [videoId] });
  }, []);

  const setPlayerVideo = useCallback((videoId: string) => {
    setPlayer((p) => (p ? { ...p, videoId } : { videoId, playlist: [videoId] }));
  }, []);

  const closeVideo = useCallback(() => setPlayer(null), []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      interests,
      setInterests,
      isLiked: (id) => likedSet.has(id),
      toggleLike,
      likedIds,
      isFollowing: (id) => followingSet.has(id),
      toggleFollow,
      followingIds,
      player,
      openVideo,
      setPlayerVideo,
      closeVideo,
    }),
    [ready, interests, setInterests, likedSet, toggleLike, likedIds, followingSet, toggleFollow, followingIds, player, openVideo, setPlayerVideo, closeVideo]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
