import { z } from "zod";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { isReservedUsername } from "@/lib/validation/reserved-usernames";
import { Category, Community, CommunityMember } from "@/models";

export const runtime = "nodejs";

/** GET /api/communities?category=<id>&q= — public & restricted communities (private ones are never listed). */
export const GET = authedRoute(async ({ req, auth }) => {
  const sp = req.nextUrl.searchParams;
  const filter: Record<string, unknown> = { visibility: { $in: ["public", "restricted"] } };
  const cat = sp.get("category");
  if (cat) filter.categoryId = objectIdSchema.parse(cat);
  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  if (q) filter.$text = { $search: q };
  const rows = await Community.find(filter).sort({ memberCount: -1 }).limit(50).lean();
  const mine = await CommunityMember.find({ userId: auth.user._id, communityId: { $in: rows.map((r) => r._id) } }).select("communityId status role").lean();
  const m = new Map(mine.map((x) => [String(x.communityId), x]));
  return ok({
    communities: rows.map((c) => ({
      id: String(c._id), name: c.name, description: c.description, visibility: c.visibility, memberCount: c.memberCount,
      categoryId: String(c.categoryId), membership: m.get(String(c._id))?.status ?? null, role: m.get(String(c._id))?.role ?? null,
    })),
  });
});

const createSchema = z
  .object({
    name: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_]+$/, "Use letters, numbers and underscores only."),
    description: z.string().trim().max(500).default(""),
    categoryId: objectIdSchema,
    visibility: z.enum(["public", "restricted", "private"]).default("public"),
    rules: z.array(z.object({ title: z.string().trim().min(1).max(100), body: z.string().trim().max(500).default("") }).strict()).max(15).default([]),
  })
  .strict();

/** POST /api/communities — creator becomes owner. Name is unique case-insensitively. */
export const POST = authedRoute(async ({ req, auth }) => {
  const body = await parseJson(req, createSchema);
  if (isReservedUsername(body.name.toLowerCase())) throw new ApiError("validation", "That name isn't available.", { name: "That name isn't available." });
  const cat = await Category.findById(body.categoryId).select("sensitive").lean();
  if (!cat) throw new ApiError("validation", "Choose a topic.", { categoryId: "Choose a topic." });
  const rules = cat.sensitive && body.rules.length === 0
    ? [{ title: "Not medical advice", body: "Share experiences and reputable sources. Posts here don't replace a qualified professional. Harmful misinformation is removed." }]
    : body.rules;
  try {
    const c = await Community.create({ ...body, rules, nameLower: body.name.toLowerCase(), ownerId: auth.user._id, memberCount: 1 });
    await CommunityMember.create({ communityId: c._id, userId: auth.user._id, role: "owner" });
    await Category.updateOne({ _id: body.categoryId }, { $inc: { communityCount: 1 } });
    return ok({ id: String(c._id), name: c.name }, { status: 201 });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new ApiError("conflict", "A community with that name already exists.", { name: "That name is taken." });
    throw e;
  }
}, { limit: "write" });
