import { ok, limitOrThrow, publicRoute } from "@/lib/api/handler";
import { usernameSchema } from "@/lib/validation/schemas";
import { normalizeUsername } from "@/lib/validation/normalize";
import { User } from "@/models";

export const runtime = "nodejs";

/** GET /api/auth/username-available?u=name — rate limited (30 burst, 1 per 2 s). */
export const GET = publicRoute(async ({ req, ip }) => {
  await limitOrThrow("usernameCheck", ip ?? "unknown");
  const raw = req.nextUrl.searchParams.get("u") ?? "";
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) return ok({ available: false, reason: parsed.error.issues[0]?.message ?? "Invalid username." });
  const taken = await User.exists({ usernameLower: normalizeUsername(parsed.data) });
  return ok({ available: !taken, reason: taken ? "That username is taken." : null });
});
