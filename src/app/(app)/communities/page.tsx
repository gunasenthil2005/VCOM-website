import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { Category, Community, CommunityMember } from "@/models";
import { CommunitiesView } from "@/components/communities/communities-view";

export const metadata: Metadata = { title: "Communities" };

export default async function CommunitiesPage() {
  const auth = await requireAuth();
  const [rows, cats] = await Promise.all([
    Community.find({ visibility: { $in: ["public", "restricted"] } }).sort({ memberCount: -1 }).limit(50).lean(),
    Category.find().sort({ order: 1 }).select("name").lean(),
  ]);
  const mine = await CommunityMember.find({ userId: auth.user._id, communityId: { $in: rows.map((r) => r._id) } }).lean();
  const m = new Map(mine.map((x) => [String(x.communityId), x]));
  return (
    <CommunitiesView
      categories={cats.map((c) => ({ id: String(c._id), name: c.name }))}
      initial={rows.map((c) => ({
        id: String(c._id), name: c.name, description: c.description ?? "", visibility: c.visibility, memberCount: c.memberCount,
        membership: m.get(String(c._id))?.status ?? null, role: m.get(String(c._id))?.role ?? null,
      }))}
    />
  );
}
