import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { listCategories } from "@/services/categories";
import { DiscoverGrid } from "@/components/categories/discover-grid";
import { UserInterest } from "@/models";

export const metadata: Metadata = { title: "Discover topics" };

/** First authenticated screen after sign-up / sign-in. */
export default async function DiscoverPage({ searchParams }: { searchParams: Promise<{ restored?: string }> }) {
  const auth = await requireAuth();
  const [categories, count, sp] = await Promise.all([
    listCategories(auth.user._id),
    UserInterest.countDocuments({ userId: auth.user._id }),
    searchParams,
  ]);
  const onboarding = count === 0;
  return (
    <div className="mx-auto max-w-6xl">
      {sp.restored === "1" && (
        <p role="status" className="mb-4 rounded-[var(--radius-control)] bg-mint/15 p-3">Welcome back — your account has been restored and deletion was cancelled.</p>
      )}
      <h1 className="text-4xl font-extrabold sm:text-5xl">{onboarding ? `What are you into, ${auth.user.fullName.split(" ")[0]}?` : "Your topics"}</h1>
      <p className="mt-3 max-w-2xl text-lg text-[var(--fg-muted)]">
        {onboarding
          ? "Pick a few topics and we'll fill your feed and suggest communities from them. You can change this whenever you like."
          : "Follow or unfollow topics. Your feed and suggestions update straight away."}
      </p>
      <div className="mt-6">
        {categories.length === 0
          ? <p className="text-[var(--fg-muted)]">No topics yet. Run <code>npm run db:seed</code> to add the default categories.</p>
          : <DiscoverGrid categories={categories} onboarding={onboarding} />}
      </div>
    </div>
  );
}
