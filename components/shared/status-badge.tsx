import { cn } from "@/lib/utils";
import { isPaidPlan } from "@/src/lib/customer/plans";
import type { PlanCode } from "@/src/types/customer";

const tones = {
  success: "bg-success/10 text-success ring-success/20",
  warning: "bg-warning/10 text-warning ring-warning/25",
  error: "bg-error/10 text-error ring-error/20",
  neutral: "bg-muted text-muted-foreground ring-border",
  primary: "bg-primary/10 text-primary ring-primary/20",
};

export function StatusBadge({ value, tone = "neutral", dot = true }: { value: string; tone?: keyof typeof tones; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone])}>
      {dot ? <span className="size-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {value}
    </span>
  );
}

export function PlanBadge({ plan }: { plan: PlanCode }) {
  const label = plan.charAt(0) + plan.slice(1).toLowerCase();
  return <StatusBadge value={label} tone={isPaidPlan(plan) ? "primary" : "neutral"} dot={false} />;
}
