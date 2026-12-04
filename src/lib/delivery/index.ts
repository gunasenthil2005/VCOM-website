import "server-only";
import { env } from "@/config/env";

/**
 * Configurable delivery providers.
 *  - Email: SMTP (e.g. Gmail with an App Password) when SMTP_USER and
 *           SMTP_APP_PASSWORD are set; otherwise the Resend HTTP API when
 *           EMAIL_PROVIDER_API_KEY is set.
 *  - SMS:   Twilio Messages API when SMS_PROVIDER_* are set (paid / trial).
 *  - Dev:   when no provider is configured AND NODE_ENV=development AND
 *           DEV_OTP_CONSOLE=true, the message is printed to the server console.
 *           env.ts refuses to start production with DEV_OTP_CONSOLE enabled, and
 *           this module throws in production if no provider is configured.
 */
export type Channel = "email" | "phone";

export class DeliveryUnavailableError extends Error {}

function devConsole(channel: Channel, to: string, subject: string, text: string) {
  const e = env();
  if (e.NODE_ENV === "production" || !e.DEV_OTP_CONSOLE) {
    throw new DeliveryUnavailableError(`No ${channel} provider configured`);
  }
  console.info(`\n[vcom:DEV-ONLY ${channel}] to=${to}\n  ${subject}\n  ${text}\n`);
}

type Mailer = { sendMail: (m: Record<string, unknown>) => Promise<unknown> };
let smtp: Mailer | null = null;

async function viaSmtp(to: string, subject: string, text: string, html?: string) {
  const e = env();
  if (!smtp) {
    const nodemailer = (await import("nodemailer")).default;
    smtp = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      secure: e.SMTP_PORT === 465,
      auth: { user: e.SMTP_USER, pass: e.SMTP_APP_PASSWORD },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    }) as Mailer;
  }
  try {
    // Gmail only sends From the authenticated account, so default to it.
    await smtp.sendMail({ from: e.EMAIL_FROM_ADDRESS || e.SMTP_USER, to, subject, text, html });
  } catch (err) {
    smtp = null;
    throw new DeliveryUnavailableError(`smtp ${(err as { responseCode?: number }).responseCode ?? "error"}`);
  }
}

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  const e = env();
  if (e.SMTP_USER && e.SMTP_APP_PASSWORD) return viaSmtp(to, subject, text, html);
  if (!e.EMAIL_PROVIDER_API_KEY) return devConsole("email", to, subject, text);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${e.EMAIL_PROVIDER_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: e.EMAIL_FROM_ADDRESS, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new DeliveryUnavailableError(`email provider ${res.status}`);
}

export async function sendSms(to: string, text: string) {
  const e = env();
  if (!e.SMS_PROVIDER_API_KEY || !e.SMS_PROVIDER_ACCOUNT_SID) return devConsole("phone", to, "SMS", text);
  const auth = Buffer.from(`${e.SMS_PROVIDER_ACCOUNT_SID}:${e.SMS_PROVIDER_API_KEY}`).toString("base64");
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${e.SMS_PROVIDER_ACCOUNT_SID}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: to, From: e.SMS_SENDER_ID, Body: text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new DeliveryUnavailableError(`sms provider ${res.status}`);
}

const PURPOSE_TEXT: Record<string, string> = {
  register: "finish creating your VCOM account",
  login: "sign in to VCOM",
  reset: "reset your VCOM password",
  email_change: "confirm your new email on VCOM",
  phone_change: "confirm your new phone number on VCOM",
  sensitive: "confirm a security change on VCOM",
  delete: "confirm deleting your VCOM account",
};

export async function sendOtp(channel: Channel, to: string, code: string, purpose: string) {
  const why = PURPOSE_TEXT[purpose] ?? "continue on VCOM";
  const text = `Your VCOM code is ${code}. Use it to ${why}. It expires in 5 minutes. Never share this code — VCOM staff will never ask for it.`;
  if (channel === "email") {
    await sendEmail(to, `${code} is your VCOM code`, text);
  } else {
    await sendSms(to, `VCOM: ${code} is your code to ${why}. Expires in 5 min. Don't share it.`);
  }
}

export async function sendWelcome(channel: Channel, to: string, name: string, username: string) {
  const first = name.split(" ")[0] || username;
  if (channel === "email") {
    await sendEmail(
      to,
      "Your VCOM account is ready",
      `Hi ${first},\n\nYour VCOM account @${username} has been created and verified.\n\nPick a few topics you're into and your feed will fill up from there.\n\nIf you didn't create this account, reply to this email and we'll help you remove it.\n\n— VCOM`,
    );
  } else {
    await sendSms(to, `VCOM: Welcome, ${first}! Your account @${username} is ready.`);
  }
}

export async function sendSecurityNotice(channel: Channel, to: string, subject: string, text: string) {
  if (channel === "email") await sendEmail(to, subject, text);
  else await sendSms(to, `VCOM: ${text}`);
}
