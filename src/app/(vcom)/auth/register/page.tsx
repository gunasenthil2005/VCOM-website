import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      intro="We'll send a 6-digit code to confirm your email or phone."
      footer={<>Already on VCOM? <Link href="/auth/login" className="font-bold text-signal underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <RegisterForm />
    </AuthShell>
  );
}
