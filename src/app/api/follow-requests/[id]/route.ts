import { z } from "zod";
import { authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { respondToRequest } from "@/services/follows";

export const runtime = "nodejs";

const schema = z.object({ action: z.enum(["accept", "reject"]) }).strict();

/** POST /api/follow-requests/:id — accept or reject a request sent to you (receiver only, once). */
export const POST = authedRoute<{ id: string }>(async ({ req, auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const { action } = await parseJson(req, schema);
  return ok(await respondToRequest(auth.user, id, action));
}, { limit: "write" });
