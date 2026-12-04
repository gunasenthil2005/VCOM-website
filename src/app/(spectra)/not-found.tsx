import Link from "next/link";
import { LogoMark } from "@/spectra/components/layout/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="mx-auto w-max opacity-80">
          <LogoMark size={56} />
        </div>
        <p className="mt-6 font-display text-6xl font-bold text-gradient">404</p>
        <h1 className="mt-2 font-display text-xl font-semibold text-white">This page drifted out of the spectrum</h1>
        <p className="mt-2 text-sm text-white/50">The link may be broken, or the page may have moved.</p>
        <Link href="/home" className="mt-6 inline-flex h-11 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white">
          Back to Home
        </Link>
      </div>
    </main>
  );
}
