import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck, SlidersHorizontal, UserX } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { HeroVisual } from "@/components/three/hero-visual";
import { ModePreview } from "@/components/landing/mode-preview";
import { DEFAULT_CATEGORIES } from "@/config/categories";
import { getAuth } from "@/lib/auth/session";

export default async function LandingPage() {
  if (await getAuth().catch(() => null)) redirect("/home");

  return (
    <>
      <header className="sticky top-0 z-[var(--z-nav)] border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-md">
        <nav aria-label="Primary" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="VCOM home" className="rounded-[var(--radius-control)]"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="rounded-[var(--radius-control)] px-4 py-2 font-bold hover:bg-[var(--bg-raised)]">Sign in</Link>
            <Link href="/auth/register" className="rounded-[var(--radius-control)] bg-signal px-4 py-2 font-bold text-white hover:bg-signal-strong">Create account</Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* Hero — the one orchestrated moment on the page */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 right-[-10%] size-[44rem] rounded-full bg-signal/25 blur-[120px]" aria-hidden />
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 pt-14 pb-10 sm:px-8 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.05fr_1fr] lg:pt-0">
            <div className="relative z-10">
              <h1 className="text-[length:var(--text-hero)] font-extrabold leading-[0.95] [&>span]:block [&>span]:animate-[rise_0.9s_var(--ease-out-quint)_both]">
                <span>Find your people.</span>
                <span style={{ animationDelay: "120ms" }}>Then make</span>
                <span style={{ animationDelay: "240ms" }}>something together.</span>
              </h1>
              <p className="mt-7 max-w-xl text-xl text-[var(--fg-muted)]">
                VCOM brings short videos, community threads and private messages into one place, organised around what you're into.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/auth/register" className="inline-flex h-14 items-center rounded-[var(--radius-control)] bg-signal px-7 text-lg font-bold text-white hover:bg-signal-strong">Create your account</Link>
                <Link href="/auth/login" className="inline-flex h-14 items-center rounded-[var(--radius-control)] px-7 text-lg font-bold ring-1 ring-[var(--line)] hover:ring-signal">I already have one</Link>
              </div>
            </div>
            <div className="relative h-[22rem] sm:h-[30rem] lg:h-[40rem]">
              <HeroVisual />
            </div>
          </div>
        </section>

        <section aria-labelledby="modes" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <h2 id="modes" className="max-w-2xl text-4xl font-extrabold sm:text-5xl">One account, three ways to take part.</h2>
          <div className="mt-14"><ModePreview /></div>
        </section>

        <section aria-labelledby="communities" className="border-y border-[var(--line)] bg-[var(--bg-sunk)]">
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
            <div className="grid gap-12 lg:grid-cols-[22rem_1fr]">
              <div>
                <h2 id="communities" className="text-4xl font-extrabold sm:text-5xl">Start with what you care about.</h2>
                <p className="mt-5 text-lg text-[var(--fg-muted)]">
                  When you join, pick a few interests. Your home feed and suggested communities follow those choices — and you can change them, or turn personalised recommendations off, whenever you like.
                </p>
              </div>
              <ul className="flex flex-wrap content-start gap-x-6 gap-y-3" aria-label="Topics on VCOM">
                {DEFAULT_CATEGORIES.map((c, i) => (
                  <li key={c.slug} className="font-display text-2xl font-bold sm:text-3xl" style={{ color: i % 5 === 0 ? `hsl(${c.hue} 85% 72%)` : undefined }}>
                    {c.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="safety" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <h2 id="safety" className="max-w-2xl text-4xl font-extrabold sm:text-5xl">Your account stays yours.</h2>
          <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {[
              { icon: KeyRound, t: "A code with every sign-in", d: "After your password, we send a one-time code to your verified email or phone, so a leaked password alone isn't enough." },
              { icon: ShieldCheck, t: "Breached passwords are blocked", d: "New passwords are checked against known data breaches without your password ever leaving our servers." },
              { icon: SlidersHorizontal, t: "You decide what shapes your feed", d: "Recommendations use only the interests, follows and likes you choose. Clear your history or switch personalisation off at any time." },
              { icon: UserX, t: "Leave cleanly", d: "See every device that's signed in, sign them out, download your data, or delete your account from settings." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="flex gap-4">
                <Icon className="mt-1 size-6 shrink-0 text-mint" aria-hidden />
                <div><dt className="text-xl font-bold">{t}</dt><dd className="mt-1.5 text-[var(--fg-muted)]">{d}</dd></div>
              </div>
            ))}
          </dl>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
          <div className="relative overflow-hidden rounded-[var(--radius-stage)] bg-signal px-8 py-14 text-white sm:px-14">
            <div className="absolute -right-20 -bottom-24 size-80 rounded-full bg-bloom/50 blur-3xl" aria-hidden />
            <h2 className="relative max-w-xl text-4xl font-extrabold sm:text-5xl">Your corner of VCOM is waiting.</h2>
            <Link href="/auth/register" className="relative mt-8 inline-flex h-14 items-center rounded-[var(--radius-control)] bg-white px-7 text-lg font-bold text-ink hover:bg-paper">Create your account</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-sm text-[var(--fg-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo className="text-[var(--fg)]" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/about" className="hover:text-[var(--fg)]">About VCOM</Link>
            <Link href="/legal/privacy" className="hover:text-[var(--fg)]">Privacy Policy</Link>
            <Link href="/legal/terms" className="hover:text-[var(--fg)]">Terms of Service</Link>
          </nav>
          <p>© {new Date().getFullYear()} VCOM</p>
        </div>
      </footer>
    </>
  );
}
