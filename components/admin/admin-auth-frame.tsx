import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";

/** Shared frame for admin sign-in screens: a quiet, single-column card. */
export function AdminAuthFrame({ title, description, children, footer }: { title: string; description: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo href="/" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />Admin
          </span>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-[0_1px_2px_rgb(15_23_42/0.04)] sm:p-7">
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </main>
  );
}
