import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function UsageProgress({ label, used, limit, scope }: { label: string; used: number; limit: number | null; scope: string }) {
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const nearLimit = limit !== null && percent >= 80;
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular text-xs text-muted-foreground">
          {limit === null ? "Unlimited" : <><span className="font-medium text-foreground">{used}</span> of {limit} {scope}</>}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full bg-primary transition-[width] duration-500", nearLimit && "bg-warning", limit === null && "bg-success")} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function UsageCard({ usage, paid = false }: { usage: { invoicesUsedLifetime: number; aiUsedLifetime: number; expensesUsedThisMonth: number }; paid?: boolean }) {
  return (
    <Card className="grid gap-5">
      <div>
        <h2 className="text-[15px] font-semibold">Plan usage</h2>
        <p className="mt-1 text-sm text-muted-foreground">{paid ? "Your plan has no usage limits." : "Invoice and AI limits are lifetime; expenses reset monthly."}</p>
      </div>
      <UsageProgress label="Invoices" used={usage.invoicesUsedLifetime} limit={paid ? null : 5} scope="lifetime" />
      <UsageProgress label="AI drafts" used={usage.aiUsedLifetime} limit={paid ? null : 2} scope="lifetime" />
      <UsageProgress label="Expenses" used={usage.expensesUsedThisMonth} limit={paid ? null : 10} scope="this month" />
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <span className="font-medium">Finance charts</span>
        <span className={cn("text-xs font-medium", paid ? "text-success" : "text-muted-foreground")}>{paid ? "Included" : "Paid plan"}</span>
      </div>
    </Card>
  );
}
