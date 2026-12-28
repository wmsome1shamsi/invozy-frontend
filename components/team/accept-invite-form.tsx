"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useToast } from "@/components/common/toast";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { getCustomerApiErrorCode, getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { passwordSchema as password } from "@/src/lib/customer/validation";
import { formatDate } from "@/src/lib/customer/formatters";
import { useAcceptTeamInvite, useTeamInvitePreview } from "@/src/hooks/customer/useTeam";


const schema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Full name is required.")
      .max(100, "Use 100 characters or fewer."),
    password,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });

export function AcceptInviteForm({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const [accepted, setAccepted] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const preview = useTeamInvitePreview(token, !accepted);
  const acceptInvite = useAcceptTeamInvite(token);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { fullName: "", password: "", confirmPassword: "" } });

  useEffect(() => {
    if (!accepted) return;
    const timeout = window.setTimeout(() => router.replace("/login"), 2000);
    return () => window.clearTimeout(timeout);
  }, [accepted, router]);

  const submit = form.handleSubmit(async (values) => {
    if (acceptInvite.isPending || accepted) return;
    setSubmissionError(null);
    try {
      await acceptInvite.mutateAsync({ fullName: values.fullName, password: values.password });
      setAccepted(true);
      toast("Invitation accepted. Sign in with your email and new password.", "success");
    } catch (error) {
      const code = getCustomerApiErrorCode(error);
      const message =
        code === "INVITE_EXPIRED"
          ? "This invitation has expired. Contact the owner for a new invitation."
          : code === "INVALID_INVITE"
            ? "This invite is invalid or has already been used."
            : getCustomerApiErrorMessage(error);
      setSubmissionError(message);
    }
  });

  if (accepted) {
    return (
      <div role="status" className="grid justify-items-center gap-4 text-center">
        <div className="grid h-12 w-12 place-items-center rounded-lg bg-success/10 text-success">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Invitation accepted</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Invitation accepted. Sign in with your email and new password.</p>
        </div>
        <Button asChild href="/login" className="w-full">Go to Login</Button>
      </div>
    );
  }


  if (preview.isLoading) {
    return (
      <div className="grid justify-items-center gap-4 py-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Checking invite...</p>
      </div>
    );
  }

  if (preview.isError || !preview.data || preview.data.status !== "PENDING") {
    const code = getCustomerApiErrorCode(preview.error);
    const message =
      code === "INVITE_EXPIRED" || preview.data?.status === "EXPIRED"
        ? "This invitation has expired. Contact the owner for a new invitation."
        : code === "INVALID_INVITE" || (preview.data && preview.data.status !== "PENDING")
          ? "This invite is invalid or has already been used."
          : getCustomerApiErrorMessage(preview.error, "Unable to check this invitation. Please try again.");
    return (
      <div className="grid justify-items-center gap-4 text-center">
        <div className="grid h-12 w-12 place-items-center rounded-lg bg-error/10 text-error">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Invite unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{message}</p>
        </div>
        <Button asChild href="/login" variant="secondary" className="w-full">Back to Login</Button>
      </div>
    );
  }


  return (
    <div className="grid gap-5">
      <div className="rounded-lg border border-border bg-muted/30 p-5 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary">
          <UserPlus className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Join workspace</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Create your member login for <span className="font-medium text-foreground">{preview.data.email}</span>.</p>
        <p className="mt-2 text-xs font-medium text-muted-foreground">Expires {formatDate(preview.data.expiresAt)}</p>
      </div>
      <form className="grid gap-4" onSubmit={submit}>
        <Field label="Invited email"><Input type="email" aria-label="Invited email" readOnly value={preview.data.email} autoComplete="email" /></Field>
        <Field label="Full name" error={form.formState.errors.fullName?.message}><Input aria-label="Full name" required maxLength={100} autoComplete="name" {...form.register("fullName")} /></Field>
        <Field label="Password" error={form.formState.errors.password?.message}><Input aria-label="Password" required type="password" autoComplete="new-password" {...form.register("password")} /></Field>
        <Field label="Confirm password" error={form.formState.errors.confirmPassword?.message}><Input aria-label="Confirm password" required type="password" autoComplete="new-password" {...form.register("confirmPassword")} /></Field>
        <p className="text-sm text-muted-foreground">Use at least 8 characters with uppercase, lowercase, a number, and a special character.</p>
        {submissionError ? <p role="alert" className="text-sm text-error">{submissionError}</p> : null}
        <Button type="submit" className="w-full" isLoading={form.formState.isSubmitting || acceptInvite.isPending}><KeyRound className="h-4 w-4" />Accept Invitation &amp; Set Password</Button>
        <p className="text-center text-sm text-muted-foreground">Already accepted? <Link href="/login" className="font-medium text-primary">Log in</Link></p>
      </form>
    </div>
  );
}
