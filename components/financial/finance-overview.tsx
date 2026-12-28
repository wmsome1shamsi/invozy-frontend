"use client";

import { useQuery } from "@tanstack/react-query";
import { FinancialBreakdownChart, FinancialSummaryChart, periodLabel } from "@/components/financial/financial-charts";
import { FeatureGate } from "@/components/shared/feature-gate";
import { MetricStrip } from "@/components/shared/metric-strip";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { getStoredUserInfo } from "@/lib/auth";
import { formatCurrency } from "@/src/lib/customer/formatters";
import { centsToAmount } from "@/src/lib/customer/normalize";
import { isOwnerPermissionState } from "@/src/lib/customer/permissions";
import { isActivePaidSubscription } from "@/src/lib/customer/plans";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { financialService } from "@/src/services/customer/financial.service";

export function FinanceOverview({ variant }: { variant: "income" | "reports" }) {
  const userId = getStoredUserInfo()?.userId ?? "anonymous";
  const permissions = useWorkspacePermissions();
  const isOwner = isOwnerPermissionState(permissions.data);
  const subscription = useSubscription(isOwner);
  const subscriptionActive = !isOwner || (subscription.isSuccess && isActivePaidSubscription(subscription.data.subscription));
  const summary = useQuery({
    queryKey: ["customer", "finance-summary", userId],
    queryFn: () => financialService.summary(),
    enabled: subscriptionActive,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const header = variant === "income"
    ? { title: "Income", description: summary.data ? `Paid income and what you kept, ${periodLabel(summary.data)}.` : "Paid income and what you kept this period." }
    : { title: "Financial reports", description: summary.data ? `Your income statement for ${periodLabel(summary.data)}.` : "Your income statement for the current period." };

  if (isOwner && subscription.isLoading) {
    return <PageSkeleton />;
  }

  return (
    <div className="grid gap-6">
      <PageHeader title={header.title} description={header.description} />
      {isOwner && !subscriptionActive ? (
        <FeatureGate allowed={false} title={variant === "income" ? "Income charts are on the Paid plan" : "Financial reports are on the Paid plan"} description="Upgrade to see where your money comes from and where it goes, updated as invoices are paid.">
          {null}
        </FeatureGate>
      ) : summary.isError ? (
        <ErrorState title="Couldn't load your finance summary" onRetry={() => summary.refetch()} />
      ) : (
        <>
          <MetricStrip
            loading={summary.isLoading}
            metrics={[
              { label: "Income", dot: "bg-success", value: summary.data ? formatCurrency(centsToAmount(summary.data.incomeCents)) : "", hint: "From paid invoices" },
              { label: "Expenses", dot: "bg-accent", value: summary.data ? formatCurrency(centsToAmount(summary.data.expensesCents)) : "", hint: "Recorded expenses" },
              { label: "Net savings", dot: "bg-primary", value: summary.data ? formatCurrency(centsToAmount(summary.data.savingsCents)) : "", hint: "Income minus expenses" },
            ]}
          />
          {summary.data ? (
            variant === "income" ? (
              <FinancialSummaryChart summary={summary.data} />
            ) : (
              <div className="grid gap-6">
                <FinancialSummaryChart summary={summary.data} />
                <FinancialBreakdownChart summary={summary.data} />
              </div>
            )
          ) : summary.isLoading ? (
            <div className="h-80 animate-pulse rounded-xl bg-muted" />
          ) : null}
        </>
      )}
    </div>
  );
}
