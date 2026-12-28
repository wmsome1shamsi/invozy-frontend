import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Verify your Smart Invoice email address.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function VerifyEmailPage() {
  return (
    <AuthCard title="Verify your email" description="Enter the code we sent to your email, or open the link in that email.">
      <Suspense><VerifyEmailForm /></Suspense>
    </AuthCard>
  );
}
