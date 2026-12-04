import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { getHomeFeed } from "@/services/feed";
import { Feed } from "@/components/feed/feed";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const auth = await requireAuth();
  const feed = await getHomeFeed(auth.user._id, { limit: 20 });
  return (
    <>
      <h1 className="sr-only">Home feed</h1>
      <Feed initial={feed.items} initialCursor={feed.nextCursor} source={feed.source} />
    </>
  );
}
