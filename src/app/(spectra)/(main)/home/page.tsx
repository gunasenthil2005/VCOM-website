"use client";

import { motion } from "framer-motion";
import { Compass, Sparkles, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { CategoryId, Video } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { creators, getCategory, trendingIn, videosByCategory, videosByCreators } from "@/spectra/lib/data";
import { useCurrentUser } from "@/spectra/context/CurrentUser";
import { greeting } from "@/spectra/lib/utils";
import { EmptyState } from "@/spectra/components/ui/EmptyState";
import { FeedTabs, type FeedTab } from "@/spectra/components/home/FeedTabs";
import { CreatorCard } from "@/spectra/components/creator/CreatorCard";
import { CategoryBanner } from "@/spectra/components/video/CategoryBanner";
import { CategoryRow } from "@/spectra/components/video/CategoryRow";
import { FeaturedVideo } from "@/spectra/components/video/FeaturedVideo";
import { VideoGrid } from "@/spectra/components/video/VideoGrid";

/**
 * Screen 2 — Home.
 * The core identity: a separate section per chosen interest, not one mixed feed.
 */
export default function HomePage() {
  const router = useRouter();
  const { interests, followingIds } = useApp();
  const [tab, setTab] = useState<string>("for-you");

  const tabs = useMemo<FeedTab[]>(
    () => [
      { id: "for-you", label: "For You", icon: Sparkles },
      ...interests.map((id) => {
        const c = getCategory(id)!;
        return { id, label: c.name, color: c.from };
      }),
      { id: "following", label: "Following", icon: Users },
      { id: "explore", label: "Explore", icon: Compass },
    ],
    [interests]
  );

  const featured = useMemo(() => trendingIn(interests, 4), [interests]);

  const handleTab = (id: string) => {
    if (id === "explore") {
      router.push("/explore");
      return;
    }
    setTab(id);
  };

  const { me } = useCurrentUser();
  const firstName = me.fullName.split(" ")[0];

  return (
    <div>
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-2 flex flex-wrap items-end justify-between gap-3"
      >
        <div>
          <p className="text-sm text-white/50">{greeting()}, {firstName} 👋</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Your feed, <span className="text-gradient">sorted by what you love</span>
          </h1>
        </div>
        <Link
          href="/interests"
          className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-sm font-semibold text-white/80 ring-1 ring-white/10 transition hover:bg-white/[0.09] hover:text-white hover:ring-accent/50"
        >
          <SlidersHorizontal className="h-4 w-4" /> Customize feed
        </Link>
      </motion.div>

      <FeedTabs tabs={tabs} active={tab} onChange={handleTab} />

      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mt-4">
        {tab === "for-you" && <ForYou interests={interests} featured={featured} />}
        {tab === "following" && <Following followingIds={followingIds} />}
        {interests.includes(tab as CategoryId) && <CategoryTab id={tab as CategoryId} />}
      </motion.div>
    </div>
  );
}

function ForYou({ interests, featured }: { interests: CategoryId[]; featured: Video[] }) {
  return (
    <div className="space-y-10 sm:space-y-12">
      <FeaturedVideo videos={featured} />
      {interests.map((id) => {
        const category = getCategory(id);
        if (!category) return null;
        return <CategoryRow key={id} category={category} videos={videosByCategory(id)} href={`/category/${id}`} />;
      })}
    </div>
  );
}

function CategoryTab({ id }: { id: CategoryId }) {
  const category = getCategory(id)!;
  return (
    <div className="space-y-8">
      <CategoryBanner category={category} showViewAll />
      <VideoGrid videos={videosByCategory(id)} showCategory={false} />
    </div>
  );
}

function Following({ followingIds }: { followingIds: string[] }) {
  const list = useMemo(() => videosByCreators(followingIds), [followingIds]);
  const suggestions = creators.filter((c) => !followingIds.includes(c.id)).slice(0, 6);

  return (
    <div className="space-y-10">
      {list.length === 0 ? (
        <EmptyState icon={Users} title="Your following feed is empty" description="Follow a few creators and their latest videos will show up here.">
          <div className="scrollbar-none -mx-6 flex snap-x gap-4 overflow-x-auto px-6 pb-2 text-left">
            {suggestions.map((c) => (
              <CreatorCard key={c.id} creator={c} />
            ))}
          </div>
        </EmptyState>
      ) : (
        <>
          <VideoGrid videos={list} />
          <section>
            <h2 className="mb-4 font-display text-lg font-semibold text-white">Creators you might like</h2>
            <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
              {suggestions.map((c) => (
                <CreatorCard key={c.id} creator={c} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
