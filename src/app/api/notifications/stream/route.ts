import { authedRoute } from "@/lib/api/handler";
import { notificationFingerprint } from "@/services/notifications";

export const runtime = "nodejs";

const POLL_MS = 2000;
const STREAM_MS = 25_000; // well inside serverless time limits; the browser reconnects on its own

/**
 * GET /api/notifications/stream — Server-Sent Events. Sends a `notifications`
 * event (with your unread count) whenever your notifications change: a new one
 * arrives, one is removed, or they're read on another device. The page then
 * fetches the fresh list. Works on any host and with any MongoDB tier.
 */
export const GET = authedRoute(async ({ req, auth }) => {
  const userId = auth.user._id;
  const enc = new TextEncoder();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (!closed) controller.enqueue(enc.encode(chunk));
      };
      const close = () => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        try { controller.close(); } catch { /* already closed */ }
      };
      req.signal.addEventListener("abort", close);
      write("retry: 2000\n\n");
      const started = Date.now();
      let last = "";
      const tick = async () => {
        if (closed) return;
        try {
          const fp = await notificationFingerprint(userId);
          if (fp.key !== last) {
            last = fp.key;
            write(`event: notifications\ndata: ${JSON.stringify({ unread: fp.unread })}\n\n`);
          } else {
            write(": ping\n\n");
          }
        } catch {
          /* transient database error: try again on the next tick */
        }
        if (Date.now() - started >= STREAM_MS) return close();
        timer = setTimeout(tick, POLL_MS);
      };
      await tick();
    },
    cancel() {
      closed = true;
      clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
});
