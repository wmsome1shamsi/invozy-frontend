"use client";

import { Check, Zap } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UsageCard } from "@/components/shared/usage-progress";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useCancelSubscription, useCreateCheckout, useSubscription } from "@/src/hooks/customer/useSubscription";
import { formatDate } from "@/src/lib/customer/formatters";
import { isActivePaidSubscription } from "@/src/lib/customer/plans";

const statusLabels: Record<string, { label: string; tone: "success" | "warning" | "error" | "neutral" }> = {
  ACTIVE: { label: "Active", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  PAYMENT_FAILED: { label: "Payment failed", tone: "error" },
  GRACE_PERIOD: { label: "Grace period", tone: "warning" },
};

export default function SubscriptionPage() {
  const subscription = useSubscription();
  const checkout = useCreateCheckout();
  const cancel = useCancelSubscription();
  const [confirmCancel, setConfirmCancel] = useState(false);
  if (subscription.isLoading) return <PageSkeleton />;
  if (subscription.isError || !subscription.data) return <ErrorState title="Couldn't load your subscription" onRetry={() => subscription.refetch()} />;
  const current = subscription.data.subscription;
  const isPaid = isActivePaidSubscription(current);
  const status = statusLabels[current.status] ?? { label: current.status, tone: "neutral" as const };

  const plans = [
    {
      key: "free",
      name: "Free",
      price: "$0",
      period: "forever",
      description: "The essentials for trying out your invoicing workflow.",
      active: !isPaid,
      features: [
        `${current.freeInvoiceLimit} invoices, lifetime`,
        `${current.freeAiLimit} AI drafts, lifetime`,
        "10 expenses per month",
        "Invoice and quotation builder",
        "Basic financial overview",
      ],
    },
    {
      key: "paid",
      name: "Paid",
      price: "$15",
      period: "per month",
      description: "Everything you need to bill clients and track your finances.",
      active: isPaid,
      features: [
        "Unlimited invoices and AI drafts",
        "Payment links on invoices",
        "Unlimited expenses",
        "Income charts and financial reports",
        "Team members with granular access",
      ],
    },
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title="Subscription" description="Your plan, billing status and usage." />

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className={cn("grid size-11 place-items-center rounded-xl", isPaid ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            <Zap className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[15px] font-semibold">{isPaid ? "Paid plan" : "Free plan"}</p>
              <StatusBadge value={status.label} tone={status.tone} />
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {current.downgradeScheduled && current.renewalDate
                ? `Moves to Free on ${formatDate(current.renewalDate)}.`
                : current.renewalDate && isPaid
                  ? `Renews on ${formatDate(current.renewalDate)} for $15.`
                  : "Upgrade any time. No setup fees."}
            </p>
          </div>
        </div>
        {isPaid && !current.downgradeScheduled ? (
          <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel subscription</Button>
        ) : !isPaid ? (
          <Button onClick={() => checkout.mutate()} isLoading={checkout.isPending}><Zap />Upgrade to Paid</Button>
        ) : null}
      </Card>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.key}
              className={cn(
                "relative flex flex-col rounded-xl border bg-card",
                plan.key === "paid" ? "border-primary/40 ring-1 ring-primary/20" : "border-border",
              )}
            >
              <div className="grid gap-5 p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{plan.name}</h2>
                  {plan.active ? <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Current plan</span> : null}
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="tabular text-4xl font-semibold tracking-tight">{plan.price}</span>
                    <span className="text-sm text-muted-foreground">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{plan.description}</p>
                </div>
                <ul className="grid gap-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <Check className={cn("mt-0.5 size-4 shrink-0", plan.key === "paid" ? "text-primary" : "text-muted-foreground")} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto p-6 pt-0">
                {plan.key === "paid" && !isPaid ? (
                  <Button onClick={() => checkout.mutate()} isLoading={checkout.isPending} className="w-full">Upgrade to Paid</Button>
                ) : (
                  <Button variant="secondary" disabled className="w-full">{plan.active ? "Your current plan" : "Included"}</Button>
                )}
              </div>
            </div>
          ))}
        </div>
        <UsageCard usage={subscription.data.usage} paid={isPaid} />
      </section>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel your subscription?"
        description={current.renewalDate ? `You'll keep Paid features until ${formatDate(current.renewalDate)}, then move to the Free plan and its limits.` : "You'll move to the Free plan and its limits."}
        confirmLabel="Cancel subscription"
        destructive
        loading={cancel.isPending}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => cancel.mutate(undefined, { onSettled: () => setConfirmCancel(false) })}
      />
    </div>
  );
}
