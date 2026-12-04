import { z } from "zod";
import { isReservedUsername } from "./reserved-usernames";
import { normalizeEmail, normalizePhone, normalizeUsername } from "./normalize";

/**
 * Shared Zod schemas — imported by both client forms (inline validation) and
 * route handlers (authoritative validation). The backend never trusts the client.
 */

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128; // rejected above this, never truncated

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters. A passphrase of several words works well.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Usernames need at least 3 characters.")
  .max(30, "Usernames can have at most 30 characters.")
  .regex(/^[a-zA-Z0-9](?:[a-zA-Z0-9._]*[a-zA-Z0-9])?$/, "Use letters, numbers, dots and underscores. Start and end with a letter or number.")
  .refine((v) => !/[._]{2}/.test(v), "Dots and underscores can't be next to each other.")
  .refine((v) => !isReservedUsername(normalizeUsername(v)), "This username isn't available.");

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email("Enter a valid email address.")
  .transform(normalizeEmail);

export const phoneSchema = z
  .string()
  .trim()
  .max(24)
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid phone number including the country code, e.g. +91 98765 43210." });
      return z.NEVER;
    }
    return n;
  });

// Optional at the schema level: when CAPTCHA is enabled, verifyCaptcha() on the
// server rejects a missing/empty token; when it is switched off, none is sent.
export const captchaSchema = z.string().max(2048).optional().default("");

/** Minimum age policy (COPPA / DPDP-style). */
export const MIN_AGE = 13;

export const dobSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth.")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return false;
    const now = new Date();
    let age = now.getUTCFullYear() - d.getUTCFullYear();
    const m = now.getUTCMonth() - d.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
    return age >= MIN_AGE && age <= 120;
  }, `You must be at least ${MIN_AGE} years old to use VCOM.`);

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your name.").max(80),
    username: usernameSchema,
    contactType: z.enum(["email", "phone"]),
    email: z.string().optional(),
    phone: z.string().optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
    dateOfBirth: dobSchema,
    acceptTerms: z.literal(true, { errorMap: () => ({ message: "You must accept the Terms of Service." }) }),
    acceptPrivacy: z.literal(true, { errorMap: () => ({ message: "You must accept the Privacy Policy." }) }),
    captchaToken: captchaSchema,
  })
  .strict()
  .superRefine((d, ctx) => {
    if (d.password !== d.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords don't match." });
    }
    if (d.contactType === "email") {
      const r = emailSchema.safeParse(d.email ?? "");
      if (!r.success) ctx.addIssue({ code: "custom", path: ["email"], message: r.error.issues[0]?.message ?? "Invalid email." });
    } else {
      const r = phoneSchema.safeParse(d.phone ?? "");
      if (!r.success) ctx.addIssue({ code: "custom", path: ["phone"], message: r.error.issues[0]?.message ?? "Invalid phone." });
    }
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1, "Enter your username, email or phone number.").max(254),
    password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX),
    rememberMe: z.boolean().optional().default(false),
    captchaToken: captchaSchema,
  })
  .strict();

export const otpVerifySchema = z.object({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code.") }).strict();

export const otpSendSchema = z
  .object({ channel: z.enum(["email", "phone"]).optional(), captchaToken: captchaSchema.optional() })
  .strict();

export const forgotPasswordSchema = z
  .object({ identifier: z.string().trim().min(1).max(254), captchaToken: captchaSchema })
  .strict();

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .strict()
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match." });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(PASSWORD_MAX), password: passwordSchema, confirmPassword: z.string() })
  .strict()
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match." });

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id.");

export const paginationSchema = z.object({
  cursor: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
