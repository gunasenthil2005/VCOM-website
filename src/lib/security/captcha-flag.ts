/**
 * CAPTCHA on/off switch, shared by server and browser code.
 *
 * Off unless NEXT_PUBLIC_CAPTCHA_ENABLED is exactly "true". While off, no
 * widget is shown and the server skips Turnstile verification; the other
 * defences (per-IP and per-account rate limits, OTP second step, breached-
 * password checks) still apply. Turn it back on by setting the variable to
 * "true" in Vercel and redeploying (it is baked in at build time).
 */
export const CAPTCHA_ENABLED = process.env.NEXT_PUBLIC_CAPTCHA_ENABLED === "true";
