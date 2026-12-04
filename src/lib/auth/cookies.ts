import "server-only";
import { cookies } from "next/headers";

/**
 * Cookie names use the __Host- prefix in production: the browser then requires
 * Secure, Path=/ and no Domain attribute, which blocks subdomain cookie injection.
 */
const prod = process.env.NODE_ENV === "production";
export const COOKIE = {
  session: prod ? "__Host-vcom_session" : "vcom_session",
  pending: prod ? "__Host-vcom_pending" : "vcom_pending", // in-flight OTP challenge
  reset: prod ? "__Host-vcom_reset" : "vcom_reset", // password-reset authorization
} as const;

type Opts = { maxAgeSec?: number };

export async function setSecureCookie(name: string, value: string, { maxAgeSec }: Opts = {}) {
  (await cookies()).set(name, value, {
    httpOnly: true,
    secure: prod,
    sameSite: "lax",
    path: "/",
    ...(maxAgeSec ? { maxAge: maxAgeSec } : {}),
  });
}

export async function readCookie(name: string): Promise<string | undefined> {
  return (await cookies()).get(name)?.value;
}

export async function clearCookie(name: string) {
  (await cookies()).set(name, "", { httpOnly: true, secure: prod, sameSite: "lax", path: "/", maxAge: 0 });
}
