import { ApiError, authedRoute } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { ProfileImage } from "@/models";

export const runtime = "nodejs";

/**
 * GET /api/users/:id/avatar — a user's profile picture from MongoDB.
 * Signed-in users only. The URL carries ?v=<timestamp>, so a new upload
 * changes the URL and browsers fetch the new image immediately.
 */
export const GET = authedRoute<{ id: string }>(async ({ params }) => {
  const id = objectIdSchema.parse(params.id);
  const img = await ProfileImage.findOne({ userId: id }).select("contentType data").lean();
  if (!img) throw new ApiError("not_found", "No profile picture.");
  // lean() returns a BSON Binary for Buffer fields; normalise to a Buffer.
  const raw = img.data as unknown as Buffer | { buffer: Uint8Array };
  const data = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.buffer);
  return new Response(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": img.contentType,
      "Content-Length": String(data.length),
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
