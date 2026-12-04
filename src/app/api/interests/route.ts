import { z } from "zod";
import { authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { setInterests } from "@/services/categories";
import { UserInterest } from "@/models";

export const runtime = "nodejs";

const schema = z.object({ categoryIds: z.array(objectIdSchema).max(30) }).strict();

/** GET /api/interests — my followed categories. */
export const GET = authedRoute(async ({ auth }) => {
  const rows = await UserInterest.find({ userId: auth.user._id }).select("categoryId").lean();
  return ok({ categoryIds: rows.map((r) => String(r.categoryId)) });
});

/** PUT /api/interests — replace my followed categories (empty array = skip / clear). */
export const PUT = authedRoute(async ({ req, auth }) => {
  const { categoryIds } = await parseJson(req, schema);
  return ok(await setInterests(auth.user._id, categoryIds));
}, { limit: "write" });
