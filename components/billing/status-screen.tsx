import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock3, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { cn } from "@/lib/utils";

type Tone = "success" | "pending" | "error" | "loading";

const icons = {
  success: { Icon: CheckCircle2, className: "bg-success/10 text-success" },
  pending: { Icon: Clock3, className: "bg-warning/10 text-warning" },
  error: { Icon: AlertCircle, className: "bg-error/10 text-error" },
  loading: { Icon: Loader2, className: "bg-primary/10 text-primary [&_svg]:animate-spin" },
} as const;

/** Centered, single-message screen used around checkout and payment. */
export function StatusScreen({ tone, title, description, children, footnote }: { tone: Tone; title: string; description?: string; children?: ReactNode; footnote?: ReactNode }) {
  const { Icon, className } = icons[tone];
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center"><BrandLogo href="/" /></div>
        <section className="rounded-xl border border-border bg-card p-7 text-center shadow-[0_1px_2px_rgb(15_23_42/0.04)]" aria-live="polite">
          <span className={cn("mx-auto grid size-12 place-items-center rounded-full", className)}><Icon className="size-6" /></span>
          <h1 className="mt-5 text-xl font-semibold text-foreground">{title}</h1>
          {description ? <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p> : null}
          {children ? <div className="mt-6 grid gap-2">{children}</div> : null}
        </section>
        {footnote ? <p className="mt-4 text-center text-xs text-muted-foreground">{footnote}</p> : null}
      </div>
    </main>
  );
}
