import { authedRoute, ok } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { followUser, getRelationship, unfollowUser } from "@/services/follows";

export const runtime = "nodejs";

/** GET /api/users/:id/follow — your relationship to this user. */
export const GET = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  return ok({ state: await getRelationship(auth.user._id, id) });
});

/** POST /api/users/:id/follow — follow (public account) or send a follow request (private account). Idempotent. */
export const POST = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  return ok(await followUser(auth.user, id));
}, { limit: "write" });

/** DELETE /api/users/:id/follow — unfollow, or withdraw a pending request. Idempotent. */
export const DELETE = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  return ok(await unfollowUser(auth.user._id, id));
}, { limit: "write" });
