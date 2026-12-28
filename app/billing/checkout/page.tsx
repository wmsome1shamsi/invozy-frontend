"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusScreen } from "@/components/billing/status-screen";
import { openPaddleCheckout } from "@/src/lib/customer/paddle";

export default function BillingCheckoutPage() {
  return (
    <Suspense fallback={<BillingCheckoutLoading />}>
      <BillingCheckoutContent />
    </Suspense>
  );
}

function BillingCheckoutLoading() {
  return <StatusScreen tone="loading" title="Opening secure checkout" description="The payment window will open in a moment." />;
}

function BillingCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("_ptxn") ?? "";
  const checkoutKind = searchParams.get("type") === "subscription" ? "subscription" : "invoice";
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const error = transactionId ? checkoutError : "Checkout transaction is missing.";

  useEffect(() => {
    if (!transactionId) return;

    let active = true;

    async function openCheckout() {
      try {
        await openPaddleCheckout(transactionId, checkoutKind);
      } catch (checkoutError) {
        if (active) {
          setCheckoutError(checkoutError instanceof Error ? checkoutError.message : "The payment window didn't open. Check your connection and try again.");
        }
      }
    }

    void openCheckout();

    return () => {
      active = false;
    };
  }, [checkoutKind, transactionId]);

  if (error) {
    return (
      <StatusScreen tone="error" title="Checkout couldn't open" description={transactionId ? error : checkoutKind === "subscription" ? "This checkout link is incomplete. Start again from your subscription page." : "This payment link is incomplete. Ask the business that sent it for a new link."}>
        {transactionId ? <Button type="button" className="w-full" onClick={() => router.refresh()}>Try again</Button> : null}
        {checkoutKind === "subscription" ? <Button asChild href="/app/subscription" variant={transactionId ? "ghost" : "primary"} className="w-full">Go to subscription</Button> : null}
      </StatusScreen>
    );
  }

  return <BillingCheckoutLoading />;
}
