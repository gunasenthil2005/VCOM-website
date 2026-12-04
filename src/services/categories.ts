import "server-only";
import type { Types } from "mongoose";
import { Category, UserInterest } from "@/models";

export type CategoryView = {
  id: string; slug: string; name: string; description: string; icon: string; hue: number;
  sensitive: boolean; communityCount: number; followerCount: number; trending: boolean; following: boolean;
};

/** Trending = top 5 categories by real 7-day activity (only when activity > 0). */
export async function listCategories(userId?: Types.ObjectId): Promise<CategoryView[]> {
  const [cats, mine] = await Promise.all([
    Category.find().sort({ order: 1 }).lean(),
    userId ? UserInterest.find({ userId }).select("categoryId").lean() : Promise.resolve([]),
  ]);
  const following = new Set(mine.map((m) => String(m.categoryId)));
  const trendingIds = new Set(
    [...cats].filter((c) => c.activity7d > 0).sort((a, b) => b.activity7d - a.activity7d).slice(0, 5).map((c) => String(c._id)),
  );
  return cats.map((c) => ({
    id: String(c._id), slug: c.slug, name: c.name, description: c.description, icon: c.icon, hue: c.hue ?? 260,
    sensitive: !!c.sensitive, communityCount: c.communityCount ?? 0, followerCount: c.followerCount ?? 0,
    trending: trendingIds.has(String(c._id)), following: following.has(String(c._id)),
  }));
}

/** Replace the user's interest set; keeps follower counters in step. */
export async function setInterests(userId: Types.ObjectId, categoryIds: string[]) {
  const valid = await Category.find({ _id: { $in: categoryIds } }).select("_id").lean();
  const next = new Set(valid.map((v) => String(v._id)));
  const current = new Set((await UserInterest.find({ userId }).select("categoryId").lean()).map((c) => String(c.categoryId)));
  const add = [...next].filter((id) => !current.has(id));
  const remove = [...current].filter((id) => !next.has(id));
  if (add.length) {
    await UserInterest.insertMany(add.map((categoryId) => ({ userId, categoryId })), { ordered: false }).catch(() => {});
    await Category.updateMany({ _id: { $in: add } }, { $inc: { followerCount: 1 } });
  }
  if (remove.length) {
    await UserInterest.deleteMany({ userId, categoryId: { $in: remove } });
    await Category.updateMany({ _id: { $in: remove } }, { $inc: { followerCount: -1 } });
  }
  return { added: add.length, removed: remove.length, total: next.size };
}
