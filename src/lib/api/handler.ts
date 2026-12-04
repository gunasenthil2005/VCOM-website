import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { AuthError, requireAuth, type AuthContext } from "@/lib/auth/session";
import { connectDB } from "@/lib/mongodb/connect";
import { rateLimit } from "@/lib/rate-limit";
import type { PolicyKey } from "@/lib/rate-limit/token-bucket";
import { clientIp } from "@/lib/security/request";

/**
 * Consistent JSON envelope:
 *   success: { ok: true,  data: T }
 *   failure: { ok: false, error: { code, message, fields? } }
 * Internal error details are logged server-side and never returned.
 */
export type ApiErrorCode =
  | "bad_request" | "validation" | "unauthenticated" | "forbidden" | "not_found" | "conflict"
  | "rate_limited" | "captcha" | "invalid_credentials" | "otp_invalid" | "otp_expired" | "otp_locked"
  | "reauth_required" | "payload_too_large" | "unavailable" | "internal";

const STATUS: Record<ApiErrorCode, number> = {
  bad_request: 400, validation: 422, unauthenticated: 401, forbidden: 403, not_found: 404, conflict: 409,
  rate_limited: 429, captcha: 400, invalid_credentials: 401, otp_invalid: 400, otp_expired: 400, otp_locked: 429,
  reauth_required: 403, payload_too_large: 413, unavailable: 503, internal: 500,
};

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message: string, public fields?: Record<string, string>, public retryAfterSec?: number) {
    super(message);
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(e: ApiError) {
  const res = NextResponse.json(
    { ok: false, error: { code: e.code, message: e.message, ...(e.fields ? { fields: e.fields } : {}) } },
    { status: STATUS[e.code] },
  );
  if (e.retryAfterSec) res.headers.set("Retry-After", String(e.retryAfterSec));
  return res;
}

const MAX_BODY_BYTES = 64 * 1024;

export async function parseJson<S extends ZodTypeAny>(req: NextRequest, schema: S): Promise<z.output<S>> {
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY_BYTES) throw new ApiError("payload_too_large", "Request is too large.");
  if (!req.headers.get("content-type")?.includes("application/json")) throw new ApiError("bad_request", "Expected JSON.");
  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) throw new ApiError("payload_too_large", "Request is too large.");
    raw = JSON.parse(text);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("bad_request", "Malformed JSON.");
  }
  return schema.parse(raw);
}

export function zodFields(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.join(".") || "_";
    out[k] ??= i.message;
  }
  return out;
}

export async function limitOrThrow(policy: PolicyKey, subject: string) {
  const d = await rateLimit(policy, subject);
  if (!d.allowed) throw new ApiError("rate_limited", "Too many requests. Please wait and try again.", undefined, d.retryAfterSec);
}

type Ctx<P> = { req: NextRequest; params: P; ip: string | null };
type AuthedCtx<P> = Ctx<P> & { auth: AuthContext };

/** Wrap a public route: DB connect + uniform error handling. */
export function publicRoute<P = Record<string, string>>(fn: (c: Ctx<P>) => Promise<Response>) {
  return async (req: NextRequest, { params }: { params: Promise<P> }) => {
    try {
      await connectDB();
      return await fn({ req, params: await params, ip: clientIp(req) });
    } catch (e) {
      return handleError(e);
    }
  };
}

/** Wrap an authenticated route; optional per-user rate-limit policy. */
export function authedRoute<P = Record<string, string>>(fn: (c: AuthedCtx<P>) => Promise<Response>, opts: { limit?: PolicyKey } = {}) {
  return publicRoute<P>(async (c) => {
    const auth = await requireAuth();
    if (opts.limit) await limitOrThrow(opts.limit, String(auth.user._id));
    return fn({ ...c, auth });
  });
}

export function handleError(e: unknown) {
  if (e instanceof ApiError) return fail(e);
  if (e instanceof ZodError) return fail(new ApiError("validation", "Please check the highlighted fields.", zodFields(e)));
  if (e instanceof AuthError) {
    return fail(new ApiError(e.code === "reauth_required" ? "reauth_required" : "unauthenticated", e.code === "reauth_required" ? "Please confirm your password to continue." : "Please sign in."));
  }
  if ((e as { code?: number })?.code === 11000) return fail(new ApiError("conflict", "That already exists."));
  console.error("[vcom] unhandled API error", e instanceof Error ? e.message : "unknown");
  return fail(new ApiError("internal", "Something went wrong. Please try again."));
}
