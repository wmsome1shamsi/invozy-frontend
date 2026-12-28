import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminAuthFrame } from "@/components/admin/admin-auth-frame";
import { ROUTES } from "@/lib/constants";

export default function ForgotPasswordPage() {
  return (
    <AdminAuthFrame title="Reset your admin password" description="Self-service reset isn't available for admin accounts yet. Ask a super admin on your team to reset your password, then sign in again.">
      <Link className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-input bg-card text-sm font-medium hover:bg-muted" href={ROUTES.login}><ArrowLeft className="size-4" />Back to sign in</Link>
    </AdminAuthFrame>
  );
}
