"use client";

import Link from "next/link";
import { ArrowUpRight, FilePlus2, FileText, ReceiptText, Sparkles, Wallet } from "lucide-react";
import { MetricStrip } from "@/components/shared/metric-strip";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UsageCard } from "@/components/shared/usage-progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { summaryToCards } from "@/src/lib/customer/normalize";
import { hasAnyPermission, hasPermission, isOwnerPermissionState } from "@/src/lib/customer/permissions";
import { invoiceStatusLabels, invoiceStatusTone } from "@/src/lib/customer/status";
import { useDashboard } from "@/src/hooks/customer/useDashboard";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const permissions = useWorkspacePermissions();
  const dashboard = useDashboard();
  const permissionState = permissions.data;
  const canViewInvoices = hasAnyPermission(permissionState, ["invoices.view", "invoices.manage"]);
  const canViewFinance = hasPermission(permissionState, "income_dashboard.view");
  const isOwner = isOwnerPermissionState(permissionState);
  if (dashboard.isLoading) return <PageSkeleton />;
  if (dashboard.isError || !dashboard.data) return <ErrorState title="Couldn't load your dashboard" onRetry={() => dashboard.refetch()} />;

  const { user, usage, invoices, summary } = dashboard.data;
  const finance = summaryToCards(summary);
  const income = finance.income || invoices.filter((item) => item.status === "PAID").reduce((sum, item) => sum + item.amount, 0);
  const expenses = finance.expenses;
  const openInvoices = invoices.filter((item) => item.status === "UNPAID" || item.status === "PAYMENT_PROCESSING");
  const outstanding = openInvoices.reduce((sum, item) => sum + item.amount, 0);
  const metrics = [
    ...(canViewFinance
      ? [
          { label: "Income", value: income, hint: "Paid invoices this period", tone: "bg-success" },
          { label: "Expenses", value: expenses, hint: "Recorded this period", tone: "bg-accent" },
          { label: "Net savings", value: finance.savings || income - expenses, hint: income > 0 ? `${Math.round(((finance.savings || income - expenses) / income) * 100)}% of income kept` : "Income minus expenses", tone: "bg-primary" },
        ]
      : []),
    { label: "Outstanding", value: outstanding, hint: `${openInvoices.length} invoice${openInvoices.length === 1 ? "" : "s"} awaiting payment`, tone: "bg-warning" },
  ];

  const canManageInvoices = hasPermission(permissionState, "invoices.manage");
  const canManageQuotations = hasPermission(permissionState, "quotations.manage");
  const canManageExpenses = hasPermission(permissionState, "expenses.manage");

  // The dashboard endpoint only returns invoices; quotations live on their own page.
  const activity = canViewInvoices ? invoices.slice(0, 5) : [];

  return (
    <div className="grid gap-8">
      <PageHeader
        title={`${greeting()}, ${user.name.split(" ")[0]}`}
        description="Here's where your business stands today."
        actions={
          <>
            {canManageExpenses ? <Button asChild href="/app/expenses" variant="secondary"><Wallet />Add expense</Button> : null}
            {canManageQuotations ? <Button asChild href="/app/quotations/new" variant="secondary"><ReceiptText />New quotation</Button> : null}
            {canManageInvoices ? <Button asChild href="/app/invoices/new"><FilePlus2 />New invoice</Button> : null}
          </>
        }
      />

      <MetricStrip metrics={metrics.map((metric) => ({ label: metric.label, value: formatCurrency(metric.value), hint: metric.hint, dot: metric.tone }))} />

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0 p-0">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
            <div>
              <h2 className="text-[15px] font-semibold">Recent invoices</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Your five most recent invoices.</p>
            </div>
            {canViewInvoices ? (
              <Link href="/app/invoices" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                All invoices<ArrowUpRight className="size-3.5" />
              </Link>
            ) : null}
          </div>
          {activity.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {activity.map((item) => (
                <li key={item.id}>
                  <Link href={`/app/invoices/${item.id}`} className="row-accent group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 hover:bg-muted/60">
                    <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{item.client.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{item.number} · {formatDate(item.issueDate)}</span>
                    </span>
                    <span className="flex items-center gap-4">
                      <span className="tabular hidden text-sm font-semibold sm:block">{formatCurrency(item.amount, item.currency)}</span>
                      <StatusBadge value={invoiceStatusLabels[item.status] ?? item.status} tone={invoiceStatusTone(item.status)} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-t border-border px-5 py-12 text-center">
              <p className="text-sm font-medium">No activity yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Invoices you create will show up here.</p>
            </div>
          )}
        </Card>

        <div className="grid content-start gap-6">
          {isOwner ? <UsageCard usage={usage} paid={user.plan === "PAID"} /> : null}
          {canManageInvoices ? (
            <Link href="/app/invoices/new?mode=ai" className="group relative overflow-hidden rounded-xl bg-sidebar p-5 text-sidebar-foreground transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgb(12_47_44/0.7)] motion-reduce:transform-none">
              <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#2ed3bf]/15 blur-2xl transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-150 group-hover:opacity-80" aria-hidden="true" />
              <Sparkles className="relative size-5 text-[#2ed3bf] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-12 group-hover:scale-110 motion-reduce:transform-none" />
              <p className="relative mt-3 text-[15px] font-semibold text-white">Draft an invoice with AI</p>
              <p className="relative mt-1 text-sm text-sidebar-foreground/75">Describe the work in plain words and review the line items before saving.</p>
              <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#5fe3d2] ">Start a draft<ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" /></span>
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
