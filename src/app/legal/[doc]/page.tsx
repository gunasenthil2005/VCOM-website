import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";

/**
 * PLACEHOLDER legal pages. These summarise how the implemented system handles
 * data; they are NOT legal advice and must be replaced with policies reviewed
 * by a qualified lawyer before public launch.
 */
const DOCS = {
  privacy: {
    title: "Privacy Policy",
    body: [
      ["Draft notice", "This is a working draft describing how VCOM's software handles data. It must be reviewed by a lawyer before launch."],
      ["What we store", "Your name, username, date of birth, the email address or phone number you verify, an Argon2id hash of your password (never the password itself), your posts, messages, interests and settings."],
      ["Security data", "Sign-in sessions and security events store a shortened network address (for example 203.0.113.0/24) and your browser type for up to 90 days, so you can review activity and we can detect suspicious sign-ins."],
      ["Recommendations", "Your feed uses the interests, communities, creators and likes you choose. We do not infer sensitive characteristics from them. You can turn personalisation off in settings."],
      ["Deleting your account", "Deletion takes effect after a 14-day grace period, during which signing in restores your account. After that, your account and content are permanently deleted; limited security logs expire on their own schedule."],
    ],
  },
  terms: {
    title: "Terms of Service",
    body: [
      ["Draft notice", "These terms are a placeholder and must be replaced with reviewed terms before launch."],
      ["Who can join", "You must be at least 13 years old."],
      ["Your content", "You own what you post. You're responsible for it, and it must follow community rules and the law."],
      ["Health and finance communities", "Posts in these communities are personal experiences and opinions, not professional medical or financial advice."],
    ],
  },
} as const;

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const d = DOCS[(await params).doc as keyof typeof DOCS];
  return { title: d?.title ?? "Not found" };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const d = DOCS[(await params).doc as keyof typeof DOCS];
  if (!d) notFound();
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" aria-label="VCOM home"><Logo /></Link>
      <h1 className="mt-12 text-5xl font-extrabold">{d.title}</h1>
      {d.body.map(([h, p]) => (
        <section key={h} className="mt-10">
          <h2 className="text-2xl font-bold">{h}</h2>
          <p className="mt-3 text-lg leading-relaxed text-[var(--fg-muted)]">{p}</p>
        </section>
      ))}
    </main>
  );
}
