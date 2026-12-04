import Link from "next/link";
import { Logo } from "@/components/brand/logo";

/** Calm, animation-free frame for every authentication screen. */
export function AuthShell({ title, intro, children, footer }: { title: string; intro?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(28rem,36rem)]">
      <aside className="relative hidden overflow-hidden bg-ink-2 lg:block" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_30%_30%,rgb(91_91_247/0.45),transparent_70%),radial-gradient(40%_40%_at_75%_75%,rgb(255_79_154/0.3),transparent_70%)]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <p className="font-display max-w-md text-4xl font-bold leading-tight">
            Where the people who care about the same things find each other.
          </p>
        </div>
      </aside>
      <main id="main" className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="self-start rounded-[var(--radius-control)]" aria-label="VCOM home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-4xl font-extrabold">{title}</h1>
          {intro && <div className="mt-3 text-[var(--fg-muted)]">{intro}</div>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-sm text-[var(--fg-muted)]">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
