import { ok, publicRoute } from "@/lib/api/handler";
import { getAuth } from "@/lib/auth/session";
import { listCategories } from "@/services/categories";

export const runtime = "nodejs";

/** GET /api/categories — public list; includes `following` when signed in. */
export const GET = publicRoute(async () => {
  const a = await getAuth();
  return ok({ categories: await listCategories(a?.user._id) });
});
