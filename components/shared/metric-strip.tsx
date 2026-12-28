import { cn } from "@/lib/utils";

export type Metric = {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  /** Tailwind background class for the leading dot, e.g. "bg-success". */
  dot?: string;
};

const columns: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "grid-cols-2 xl:grid-cols-4",
};

/** A single surface split into figures, so related numbers read as one row. */
export function MetricStrip({ metrics, loading = false, className }: { metrics: Metric[]; loading?: boolean; className?: string }) {
  return (
    <section aria-label="Key figures" className={cn("grid gap-px overflow-hidden rounded-xl border border-border bg-border", columns[metrics.length] ?? "sm:grid-cols-3", className)}>
      {metrics.map((metric) => (
        <div key={metric.label} className="min-w-0 bg-card p-4 transition-colors duration-300 hover:bg-muted/40 sm:p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {metric.dot ? <span className={cn("size-2 rounded-full", metric.dot)} aria-hidden="true" /> : null}
            {metric.label}
          </div>
          {loading ? (
            <div className="mt-3 h-7 w-28 animate-pulse rounded-md bg-muted" />
          ) : (
            <p className="tabular mt-3 truncate text-[22px] font-semibold leading-none tracking-tight sm:text-[28px]">{metric.value}</p>
          )}
          {metric.hint ? <p className="mt-2 text-xs text-muted-foreground">{metric.hint}</p> : null}
        </div>
      ))}
    </section>
  );
}
