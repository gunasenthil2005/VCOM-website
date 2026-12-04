import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/session";
import { normalizeUsername } from "@/lib/validation/normalize";
import { Profile, User, UserInterest, Category, CommunityMember, Post } from "@/models";
import { hydratePosts } from "@/services/feed";
import { Feed } from "@/components/feed/feed";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

/**
 * Public profile. Only public fields are selected — email, phone, password
 * hash, date of birth and sessions are never read here.
 */
export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const auth = await requireAuth();
  const { username } = await params;
  const user = await User.findOne({ usernameLower: normalizeUsername(decodeURIComponent(username)), status: "active" }).select("username createdAt").lean();
  if (!user) notFound();
  const profile = await Profile.findOne({ userId: user._id }).lean();
  const isMe = String(user._id) === String(auth.user._id);
  const [interests, communities, posts] = await Promise.all([
    profile?.showInterests || isMe ? UserInterest.find({ userId: user._id }).lean() : Promise.resolve([]),
    CommunityMember.countDocuments({ userId: user._id, status: "active" }),
    profile?.isPrivate && !isMe ? Promise.resolve([]) : Post.find({ authorId: user._id, deletedAt: null }).sort({ _id: -1 }).limit(20).lean(),
  ]);
  const cats = interests.length ? await Category.find({ _id: { $in: interests.map((i) => i.categoryId) } }).select("name").lean() : [];
  const views = await hydratePosts(posts, auth.user._id);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="h-36 rounded-[var(--radius-panel)] bg-[radial-gradient(70%_120%_at_20%_0%,#5b5bf7,transparent),radial-gradient(60%_100%_at_90%_100%,#ff4f9a,transparent)]" aria-hidden />
      <div className="-mt-10 flex items-end justify-between gap-4 px-2">
        <span className="grid size-24 place-items-center rounded-full bg-ink-3 font-display text-4xl font-bold text-white ring-4 ring-[var(--bg)]" aria-hidden>
          {(profile?.displayName ?? user.username).slice(0, 1).toUpperCase()}
        </span>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold">{profile?.displayName ?? user.username}</h1>
      <p className="text-[var(--fg-muted)]">@{user.username}</p>
      {profile?.bio && <p className="mt-3 text-lg">{profile.bio}</p>}
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div><dt className="inline text-[var(--fg-muted)]">Followers </dt><dd className="inline font-bold">{profile?.followerCount ?? 0}</dd></div>
        <div><dt className="inline text-[var(--fg-muted)]">Following </dt><dd className="inline font-bold">{profile?.followingCount ?? 0}</dd></div>
        <div><dt className="inline text-[var(--fg-muted)]">Posts </dt><dd className="inline font-bold">{profile?.postCount ?? 0}</dd></div>
        <div><dt className="inline text-[var(--fg-muted)]">Communities </dt><dd className="inline font-bold">{communities}</dd></div>
      </dl>
      {cats.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Interests">
          {cats.map((c) => <li key={String(c._id)} className="rounded-[var(--radius-chip)] bg-[var(--bg-raised)] px-3 py-1 text-sm ring-1 ring-[var(--line)]">{c.name}</li>)}
        </ul>
      )}
      <h2 className="mt-10 text-xl font-bold">Posts</h2>
      {profile?.isPrivate && !isMe
        ? <p className="mt-4 text-[var(--fg-muted)]">This account is private.</p>
        : <Feed initial={views} initialCursor={null} source="personal" showComposer={isMe} />}
    </div>
  );
}
