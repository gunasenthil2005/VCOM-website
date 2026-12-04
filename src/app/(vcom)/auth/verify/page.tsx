import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyOtp } from "@/components/auth/verify-otp";

export const metadata: Metadata = { title: "Verify", robots: { index: false } };

export default function VerifyPage() {
  return (
    <AuthShell title="One more step" footer="Never share this code. VCOM staff will never ask you for it.">
      <VerifyOtp />
    </AuthShell>
  );
}
