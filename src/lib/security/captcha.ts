import "server-only";
import { env } from "@/config/env";
import { connectDB } from "@/lib/mongodb/connect";
import { CaptchaToken } from "@/models";
import { sha256 } from "./crypto";
import { CAPTCHA_ENABLED } from "./captcha-flag";

/**
 * Cloudflare Turnstile server-side verification.
 * - Always verified on the backend; client success is never trusted.
 * - Replay protection: Cloudflare rejects a token's second use
 *   ("timeout-or-duplicate"), and we also record the token hash with a TTL so a
 *   token cannot be replayed across our own endpoints.
 */
export async function verifyCaptcha(token: string | undefined, remoteIp: string | null, expectedAction?: string): Promise<boolean> {
  if (!CAPTCHA_ENABLED) return true; // switched off — see captcha-flag.ts
  if (!token || token.length > 2048) return false;
  const tokenHash = sha256(token);

  await connectDB();
  try {
    await CaptchaToken.create({ _id: tokenHash, expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
  } catch {
    return false; // duplicate key => token already used
  }

  const body = new URLSearchParams({ secret: env().CAPTCHA_SECRET_KEY, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const data = (await res.json()) as { success: boolean; action?: string; hostname?: string };
    if (!data.success) return false;
    if (expectedAction && data.action && data.action !== expectedAction) return false;
    return true;
  } catch {
    return false; // fail closed
  }
}
