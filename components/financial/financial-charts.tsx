"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { centsToAmount } from "@/src/lib/customer/normalize";
import type { FinanceSummary } from "@/src/types/customer";

const colors = {
  income: "var(--success)",
  expenses: "var(--accent)",
  savings: "var(--primary)",
};

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  boxShadow: "var(--shadow-pop)",
  fontSize: 13,
};

function amounts(summary: FinanceSummary) {
  const income = centsToAmount(summary.incomeCents);
  const expenses = centsToAmount(summary.expensesCents);
  const savings = centsToAmount(summary.savingsCents);
  return { income, expenses, savings };
}

function tooltipFormatter(value: unknown) {
  const amount = Array.isArray(value) ? Number(value[0] ?? 0) : Number(value ?? 0);
  return formatCurrency(amount);
}

function compactCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", style: "currency", currency: "USD", maximumFractionDigits: 1 }).format(value);
}

export function periodLabel(summary: FinanceSummary) {
  if (!summary.fromDate || !summary.toDate) return "Current reporting period";
  return `${formatDate(summary.fromDate)} – ${formatDate(summary.toDate)}`;
}

function retention(income: number, savings: number) {
  if (income <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((savings / income) * 100)));
}

export function FinancialSummaryChart({ summary, title = "Income vs. expenses" }: { summary: FinanceSummary; title?: string }) {
  const { income, expenses, savings } = amounts(summary);
  const bars = [
    { label: "Income", value: income, fill: colors.income },
    { label: "Expenses", value: expenses, fill: colors.expenses },
    { label: "Savings", value: savings, fill: colors.savings },
  ];
  const kept = retention(income, savings);
  const split = [
    { label: "Spent", value: Math.max(0, expenses), fill: colors.expenses },
    { label: "Kept", value: Math.max(0, savings), fill: colors.savings },
  ];
  const hasSplit = split.some((entry) => entry.value > 0);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{periodLabel(summary)}</CardDescription>
        </CardHeader>
        <div className="h-64 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bars} margin={{ top: 4, right: 4, bottom: 0, left: -8 }} barCategoryGap="38%">
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => compactCurrency(Number(value))} width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} formatter={tooltipFormatter} contentStyle={tooltipStyle} />
              <Bar dataKey="value" name="Amount" maxBarSize={72} radius={[6, 6, 0, 0]}>
                {bars.map((entry) => <Cell key={entry.label} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Where income went</CardTitle>
          <CardDescription>Share of income spent and kept.</CardDescription>
        </CardHeader>
        <div className="relative mx-auto h-48 w-48">
          {hasSplit ? (
            <PieChart width={192} height={192}>
                <Pie data={split} dataKey="value" nameKey="label" innerRadius={62} outerRadius={84} startAngle={90} endAngle={-270} stroke="var(--card)" strokeWidth={3}>
                  {split.map((entry) => <Cell key={entry.label} fill={entry.fill} />)}
                </Pie>
                <Tooltip formatter={tooltipFormatter} contentStyle={tooltipStyle} />
            </PieChart>
          ) : (
            <div className="size-full rounded-full border-[22px] border-muted" />
          )}
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="tabular text-2xl font-semibold leading-none">{kept}%</p>
              <p className="mt-1 text-xs text-muted-foreground">kept</p>
            </div>
          </div>
        </div>
        <dl className="mt-5 grid gap-2.5 text-sm">
          {split.map((entry) => (
            <div key={entry.label} className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: entry.fill }} />{entry.label}</dt>
              <dd className="tabular font-medium">{formatCurrency(entry.value)}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

/** Ledger-style statement: income, less expenses, equals net savings. */
export function FinancialBreakdownChart({ summary }: { summary: FinanceSummary }) {
  const { income, expenses, savings } = amounts(summary);
  const base = Math.max(income, expenses, 1);
  const rows = [
    { label: "Income", value: income, sign: "", color: colors.income },
    { label: "Expenses", value: expenses, sign: "−", color: colors.expenses },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Statement</CardTitle>
        <CardDescription>{periodLabel(summary)}</CardDescription>
      </CardHeader>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end md:gap-8">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="tabular font-medium">{row.sign}{formatCurrency(row.value)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full" style={{ width: `${(row.value / base) * 100}%`, backgroundColor: row.color }} />
            </div>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-input pt-4 md:min-w-48 md:flex-col md:items-end md:gap-1 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <span className="text-sm font-medium">Net savings</span>
          <span className={`tabular text-xl font-semibold ${savings < 0 ? "text-error" : "text-primary"}`}>{formatCurrency(savings)}</span>
        </div>
      </div>
    </Card>
  );
}
