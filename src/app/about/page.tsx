import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "About VCOM" };

export default function AboutPage() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" aria-label="VCOM home"><Logo /></Link>
      <h1 className="mt-12 text-5xl font-extrabold">About VCOM</h1>
      <p className="mt-6 text-xl leading-relaxed text-[var(--fg-muted)]">
        VCOM is a place to watch and make short videos, talk things through in communities, and message the people you meet there. Everything is organised around interests you choose, so the conversations you find are with people who care about the same things.
      </p>
      <Link href="/auth/register" className="mt-10 inline-flex h-12 items-center rounded-[var(--radius-control)] bg-signal px-6 font-bold text-white">Create your account</Link>
    </main>
  );
}
