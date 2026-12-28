"use client";

import type { PaddleEventData } from "@paddle/paddle-js";
import Script from "next/script";
import { useEffect, useState } from "react";
import { StatusScreen } from "@/components/billing/status-screen";
import { useSubscription } from "@/src/hooks/customer/useSubscription";

const paddleToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? "";
const paddleEnvironment = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production" ? "production" : "sandbox";

export default function PayPage() {
  const [ready, setReady] = useState(false);
  const subscription = useSubscription();

  useEffect(() => {
    if (!ready || !window.Paddle || !paddleToken) return;
    window.Paddle.Environment.set(paddleEnvironment);
    window.Paddle.Initialize({
      token: paddleToken,
      eventCallback: (event: PaddleEventData) => {
        if (event.name?.includes("checkout")) {
          void subscription.refetch();
        }
      },
    });
  }, [ready, subscription]);

  return (
    <>
      <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" strategy="afterInteractive" onLoad={() => setReady(true)} />
      {paddleToken
        ? <StatusScreen tone="loading" title="Preparing secure checkout" description="The payment window will open automatically." />
        : <StatusScreen tone="error" title="Online payment isn't available" description="This payment link can't be used right now. Contact the business that sent it." />}
    </>
  );
}
