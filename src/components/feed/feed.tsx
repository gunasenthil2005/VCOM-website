"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import type { PostView } from "@/services/feed";

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** Renders text with #hashtags linked to search. Text is rendered as React text nodes (auto-escaped). */
function Caption({ text }: { text: string }) {
  const parts = text.split(/(#[\p{L}\p{N}_]{1,50})/u);
  return (
    <p className="mt-2 text-lg leading-relaxed whitespace-pre-wrap break-words">
      {parts.map((p, i) => p.startsWith("#")
        ? <Link key={i} href={`/search?q=${encodeURIComponent(p)}`} className="font-bold text-signal hover:underline">{p}</Link>
        : <span key={i}>{p}</span>)}
    </p>
  );
}

function PostCard({ post, onRemove }: { post: PostView; onRemove: (id: string) => void }) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);

  async function toggleLike() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    const r = await api<{ likeCount: number }>(`/api/posts/${post.id}/like`, { method: next ? "POST" : "DELETE" });
    if (r.ok) setLikes(r.data.likeCount);
    else { setLiked(!next); setLikes((n) => n + (next ? -1 : 1)); }
  }

  return (
    <article className="border-b border-[var(--line)] py-5" aria-labelledby={`p-${post.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-signal/20 font-bold text-signal" aria-hidden>
          {post.author.displayName.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <Link id={`p-${post.id}`} href={`/profile/${post.author.username}`} className="font-bold hover:underline">{post.author.displayName}</Link>
          <p className="text-sm text-[var(--fg-muted)]">@{post.author.username} · <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>{post.editedAt && " · edited"}</p>
        </div>
      </header>
      <Caption text={post.caption} />
      <footer className="mt-3 flex items-center gap-1 text-[var(--fg-muted)]">
        <button onClick={toggleLike} aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] px-3 py-1.5 hover:bg-bloom/10 hover:text-bloom aria-pressed:text-bloom">
          <Heart className={`size-5 ${liked ? "fill-bloom" : ""}`} aria-hidden /><span>{likes}</span>
        </button>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5"><MessageCircle className="size-5" aria-hidden />{post.commentCount}<span className="sr-only">comments</span></span>
        {post.mine && (
          <button aria-label="Delete post" className="ml-auto rounded-[var(--radius-chip)] p-2 hover:bg-danger/10 hover:text-danger"
            onClick={async () => { if ((await api(`/api/posts/${post.id}`, { method: "DELETE" })).ok) onRemove(post.id); }}>
            <Trash2 className="size-5" aria-hidden />
          </button>
        )}
      </footer>
    </article>
  );
}

export function Feed({ initial, initialCursor, source, showComposer = true }: { initial: PostView[]; initialCursor: string | null; source: string; showComposer?: boolean }) {
  const [posts, setPosts] = useState(initial);
  const [cursor, setCursor] = useState(initialCursor);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setPosting(true);
    setError(null);
    const r = await api<{ post: PostView }>("/api/posts", { body: { caption: draft } });
    setPosting(false);
    if (!r.ok) return setError(r.error.message);
    setPosts((p) => [r.data.post, ...p]);
    setDraft("");
  }

  async function more() {
    if (!cursor) return;
    setLoadingMore(true);
    const r = await api<{ items: PostView[]; nextCursor: string | null }>(`/api/posts?cursor=${cursor}`);
    setLoadingMore(false);
    if (r.ok) { setPosts((p) => [...p, ...r.data.items]); setCursor(r.data.nextCursor); }
  }

  return (
    <div className="mx-auto max-w-2xl">
      {showComposer && <form onSubmit={publish} className="rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-4 ring-1 ring-[var(--line)]">
        <label htmlFor="composer" className="sr-only">Write a post</label>
        <textarea id="composer" rows={3} maxLength={2200} value={draft} onChange={(e) => setDraft(e.target.value)}
          placeholder="Share something with people who follow you or your topics. Add #hashtags to be found."
          className="w-full resize-none bg-transparent text-lg placeholder:text-[var(--fg-muted)]/70 focus:outline-none" />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-[var(--fg-muted)]">{draft.length}/2200</span>
          <Button type="submit" size="sm" loading={posting} disabled={!draft.trim()}>Publish</Button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm font-bold text-danger">{error}</p>}
      </form>}

      {source === "recent" && posts.length > 0 && (
        <p className="mt-6 text-sm text-[var(--fg-muted)]">Showing recent posts from everyone. Follow topics, people or communities to personalise this feed.</p>
      )}
      {posts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl font-bold">Nothing here yet</p>
          <p className="mt-2 text-[var(--fg-muted)]">Write the first post, or <Link href="/communities" className="font-bold text-signal hover:underline">join a community</Link>.</p>
        </div>
      ) : (
        <div className="mt-2">{posts.map((p) => <PostCard key={p.id} post={p} onRemove={(id) => setPosts((all) => all.filter((x) => x.id !== id))} />)}</div>
      )}
      {cursor && <div className="py-6 text-center"><Button variant="secondary" onClick={more} loading={loadingMore}>Show more posts</Button></div>}
    </div>
  );
}
