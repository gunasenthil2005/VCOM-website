import { ApiError, authedRoute, ok } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { Community, CommunityMember } from "@/models";

export const runtime = "nodejs";

/** POST — join a public community, or request access to a restricted one. */
export const POST = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const c = await Community.findById(id).select("visibility").lean();
  if (!c || c.visibility === "private") throw new ApiError("not_found", "Community not found.");
  const existing = await CommunityMember.findOne({ communityId: id, userId: auth.user._id }).lean();
  if (existing?.status === "banned") throw new ApiError("forbidden", "You can't join this community.");
  if (existing) return ok({ status: existing.status });
  const status = c.visibility === "public" ? "active" : "requested";
  await CommunityMember.create({ communityId: id, userId: auth.user._id, status });
  if (status === "active") await Community.updateOne({ _id: id }, { $inc: { memberCount: 1 } });
  return ok({ status });
}, { limit: "write" });

/** DELETE — leave (owners must transfer ownership first). */
export const DELETE = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const m = await CommunityMember.findOne({ communityId: id, userId: auth.user._id }).lean();
  if (!m) return ok({ status: null });
  if (m.role === "owner") throw new ApiError("forbidden", "Transfer ownership before leaving your community.");
  if (m.status === "banned") return ok({ status: "banned" });
  await CommunityMember.deleteOne({ _id: (m as unknown as { _id: string })._id });
  if (m.status === "active") await Community.updateOne({ _id: id }, { $inc: { memberCount: -1 } });
  return ok({ status: null });
});
