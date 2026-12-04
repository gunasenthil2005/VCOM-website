import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Account scheduled for deletion", robots: { index: false } };

export default async function DeletedPage({ searchParams }: { searchParams: Promise<{ until?: string }> }) {
  const { until } = await searchParams;
  const d = until ? new Date(until) : null;
  const when = d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-IN", { dateStyle: "long" }) : "in 14 days";
  return (
    <AuthShell title="Your account is scheduled for deletion">
      <div className="flex flex-col gap-4">
        <p>You've been signed out on every device. Your profile is hidden now, and your account and content will be permanently deleted on <strong>{when}</strong>.</p>
        <p>Changed your mind? Sign in before then and your account will be restored.</p>
        <Link href="/auth/login" className="font-bold text-signal underline-offset-4 hover:underline">Sign in to restore</Link>
      </div>
    </AuthShell>
  );
}
