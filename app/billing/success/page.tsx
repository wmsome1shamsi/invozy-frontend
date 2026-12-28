"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StatusScreen } from "@/components/billing/status-screen";
import { Button } from "@/components/ui/button";
import { getUserToken } from "@/lib/auth";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { formatDate } from "@/src/lib/customer/formatters";
import { isActivePaidSubscription } from "@/src/lib/customer/plans";

export default function BillingSuccessPage() {
  return (
    <Suspense fallback={<PaymentSuccessLoading />}>
      <BillingSuccessContent />
    </Suspense>
  );
}

function PaymentSuccessLoading() {
  return <StatusScreen tone="loading" title="Checking your payment" />;
}

function BillingSuccessContent() {
  const searchParams = useSearchParams();
  const kind = searchParams.get("type");

  if (kind !== "subscription") {
    return <InvoicePaymentSuccess />;
  }

  return <SubscriptionPaymentSuccess />;
}

function InvoicePaymentSuccess() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("_ptxn");

  return (
    <StatusScreen tone="success" title="Payment sent" description="Thanks. Your payment has been received and the invoice will be marked paid shortly. You can close this tab." footnote={transactionId ? `Reference ${transactionId}` : undefined} />
  );
}

function SubscriptionPaymentSuccess() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subscription = useSubscription();
  const transactionId = searchParams.get("_ptxn");
  const current = subscription.data?.subscription;
  const paid = isActivePaidSubscription(current);
  const [polling, setPolling] = useState(false);
  const [pollingComplete, setPollingComplete] = useState(false);

  useEffect(() => {
    if (!getUserToken()) {
      router.replace(`/login?next=${encodeURIComponent("/billing/success?type=subscription")}`);
    }
  }, [router]);

  useEffect(() => {
    if (!current || paid || pollingComplete) return;

    let active = true;
    const pollForPaid = async () => {
      await Promise.resolve();
      if (!active) return;
      setPolling(true);

      for (let attempt = 0; attempt < 12; attempt += 1) {
        if (!active) return;
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 2500));
        }
        const result = await subscription.refetch();
        if (isActivePaidSubscription(result.data?.subscription)) {
          if (active) {
            setPolling(false);
            setPollingComplete(true);
          }
          return;
        }
      }
      if (active) {
        setPolling(false);
        setPollingComplete(true);
      }
    };

    void pollForPaid();

    return () => {
      active = false;
    };
  }, [current, paid, pollingComplete, subscription]);

  if (!getUserToken()) {
    return <StatusScreen tone="loading" title="Redirecting to sign in" />;
  }

  if (subscription.isLoading || polling) {
    return <StatusScreen tone="loading" title="Confirming your payment" description="This usually takes a few seconds. Keep this page open." />;
  }

  if (subscription.isError || !subscription.data) {
    return (
      <StatusScreen tone="error" title="We couldn't check your plan" description="Your payment went through, but we couldn't load your plan status. Check again from your subscription page.">
        <Button asChild href="/app/subscription" className="w-full">Go to subscription</Button>
      </StatusScreen>
    );
  }

  if (!paid && pollingComplete) {
    return (
      <StatusScreen tone="pending" title="Payment received, plan activating" description="Your paid plan will switch on as soon as the payment is confirmed. This can take a minute." footnote={transactionId ? `Reference ${transactionId}` : undefined}>
        <Button type="button" className="w-full" onClick={() => void subscription.refetch()}>Check again</Button>
        <Button asChild href="/app/subscription" variant="ghost" className="w-full">Go to subscription</Button>
      </StatusScreen>
    );
  }

  const resolvedSubscription = subscription.data.subscription;
  const resolvedPaid = isActivePaidSubscription(resolvedSubscription);

  return (
    <StatusScreen
      tone="success"
      title={resolvedPaid ? "You're on the Paid plan" : "Your plan is up to date"}
      description={resolvedPaid ? "Unlimited invoices, AI drafts, payment links and financial reports are ready to use." : "We've refreshed your plan details."}
      footnote={resolvedSubscription.renewalDate ? `Renews ${formatDate(resolvedSubscription.renewalDate)}` : undefined}
    >
      <Button asChild href="/app/invoices/new" className="w-full">Create an invoice</Button>
      <Button asChild href="/app/dashboard" variant="ghost" className="w-full">Go to dashboard</Button>
    </StatusScreen>
  );
}
