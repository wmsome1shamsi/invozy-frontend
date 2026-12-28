import { Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FeatureGate({ allowed, title, description, children }: { allowed: boolean; title: string; description: string; children: React.ReactNode }) {
  if (allowed) return <>{children}</>;
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_srgb,var(--primary)_10%,transparent),transparent)]" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-lg flex-col items-center px-6 py-14 text-center">
        <div className="grid size-12 place-items-center rounded-xl border border-primary/20 bg-card text-primary shadow-sm">
          <Lock className="size-5" />
        </div>
        <h2 className="mt-5 text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        <ul className="mt-5 grid gap-2 text-left text-sm text-muted-foreground">
          {["Income, expense and savings charts", "Unlimited invoices and AI drafts", "Team members with granular access"].map((item) => (
            <li key={item} className="flex items-center gap-2"><Check className="size-4 text-primary" />{item}</li>
          ))}
        </ul>
        <Button asChild href="/app/subscription" className="mt-6">Upgrade to Paid</Button>
      </div>
    </div>
  );
}
