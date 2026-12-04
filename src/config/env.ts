import "server-only";
import { z } from "zod";

/**
 * Server-side environment, validated once at first use.
 * Never import this module from a client component.
 */
const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.string().url(),
    MONGODB_URI: z.string().min(1),
    MONGODB_DB_NAME: z.string().min(1),
    AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
    OTP_HMAC_SECRET: z.string().min(32, "OTP_HMAC_SECRET must be at least 32 characters"),
    NEXT_PUBLIC_CAPTCHA_ENABLED: z.string().optional().default(""),
    NEXT_PUBLIC_CAPTCHA_SITE_KEY: z.string().optional().default(""),
    CAPTCHA_SECRET_KEY: z.string().optional().default(""),
    EMAIL_PROVIDER_API_KEY: z.string().optional().default(""),
    SMTP_HOST: z.string().optional().default("smtp.gmail.com"),
    SMTP_PORT: z.coerce.number().int().optional().default(465),
    SMTP_USER: z.string().optional().default(""),
    // Gmail shows App Passwords with spaces ("abcd efgh ijkl mnop"); strip them.
    SMTP_APP_PASSWORD: z.string().optional().default("").transform((v) => v.replace(/\s+/g, "")),
    EMAIL_FROM_ADDRESS: z.string().optional().default(""),
    SMS_PROVIDER_ACCOUNT_SID: z.string().optional().default(""),
    SMS_PROVIDER_API_KEY: z.string().optional().default(""),
    SMS_SENDER_ID: z.string().optional().default(""),
    MEDIA_STORAGE_CLOUD_NAME: z.string().optional().default(""),
    MEDIA_STORAGE_API_KEY: z.string().optional().default(""),
    MEDIA_STORAGE_API_SECRET: z.string().optional().default(""),
    RATE_LIMIT_STORE_URL: z.string().optional().default(""),
    RATE_LIMIT_STORE_TOKEN: z.string().optional().default(""),
    DEV_OTP_CONSOLE: z
      .string()
      .optional()
      .transform((v) => v === "true"),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production") return;
    if (env.DEV_OTP_CONSOLE) {
      ctx.addIssue({ code: "custom", path: ["DEV_OTP_CONSOLE"], message: "Must not be enabled in production" });
    }
    const captchaOn = env.NEXT_PUBLIC_CAPTCHA_ENABLED === "true";
    if (captchaOn && (!env.CAPTCHA_SECRET_KEY || !env.NEXT_PUBLIC_CAPTCHA_SITE_KEY)) {
      ctx.addIssue({ code: "custom", path: ["CAPTCHA_SECRET_KEY"], message: "CAPTCHA is enabled but its keys are missing" });
    }
    if (captchaOn && (env.CAPTCHA_SECRET_KEY.startsWith("1x0000") || env.CAPTCHA_SECRET_KEY.startsWith("2x0000"))) {
      ctx.addIssue({ code: "custom", path: ["CAPTCHA_SECRET_KEY"], message: "Turnstile test key used in production" });
    }
    if (env.AUTH_SECRET === env.OTP_HMAC_SECRET) {
      ctx.addIssue({ code: "custom", path: ["OTP_HMAC_SECRET"], message: "Must differ from AUTH_SECRET" });
    }
    if (!env.APP_URL.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "Production APP_URL must use https" });
    }
  });

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | null = null;

export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    // Report variable names only — never values.
    const names = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid server environment: ${names}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProd = () => env().NODE_ENV === "production";
