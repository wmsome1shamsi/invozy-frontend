import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { MarketingIntro, MarketingShell } from "@/components/marketing/marketing-shell";
import { Button } from "@/components/ui/button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "InvoRights Pricing for Billing Teams",
  description: "Compare Free and Paid InvoRights plans for invoices, AI drafts, payment links, expenses, and reports. Choose your plan today.",
  path: "/pricing",
});

const rows = [
  ["Invoices", "5 in total", "Unlimited"],
  ["AI drafts", "2 in total", "Unlimited"],
  ["Quotations", "Unlimited", "Unlimited"],
  ["Tax and GST", true, true],
  ["PDF export", true, true],
  ["Expenses", "10 a month", "Unlimited"],
  ["Online payment links", false, true],
  ["Income dashboard", false, true],
  ["Financial reports with charts", false, true],
  ["Team members and permissions", false, true],
] as const;

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "",
    summary: "For trying InvoRights and sending your first invoices.",
    features: ["5 invoices", "2 AI drafts", "Unlimited quotations", "10 expenses a month", "PDF export and tax"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Paid",
    price: "$15",
    period: "/ month",
    summary: "For running your billing day to day, with no limits.",
    features: ["Unlimited invoices, AI drafts and expenses", "Online payment links for every invoice", "Income dashboard", "Financial reports with charts", "Team members and permissions"],
    cta: "Get started",
    featured: true,
  },
] as const;

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="size-4 text-primary" aria-label="Included" />;
  if (value === false) return <Minus className="size-4 text-muted-foreground" aria-label="Not included" role="img" />;
  return <span>{value}</span>;
}

export default function PricingPage() {
  return (
    <MarketingShell>
      <MarketingIntro title="Simple pricing" description="Start free. Move to the paid plan when you want online payments, unlimited documents and reports. Cancel any time." />

      <section className="mx-auto grid max-w-5xl gap-5 px-4 py-16 sm:px-6 md:grid-cols-2 lg:px-8">
        {plans.map((plan) => (
          <article key={plan.name} className={plan.featured ? "hover-lift flex flex-col rounded-xl border-2 border-primary bg-card p-7" : "hover-lift flex flex-col rounded-xl border border-border bg-card p-7"}>
            <div className="flex items-center justify-between">
              <h2 className={plan.featured ? "text-base font-semibold text-primary" : "text-base font-semibold text-foreground"}>{plan.name}</h2>
              {plan.featured ? <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Recommended</span> : null}
            </div>
            <p className="tabular mt-4 text-5xl font-semibold text-foreground">{plan.price}<span className="text-base font-normal text-muted-foreground"> {plan.period}</span></p>
            <p className="mt-3 text-sm text-muted-foreground">{plan.summary}</p>
            <ul className="mt-6 grid flex-1 content-start gap-3 border-t border-border pt-6 text-sm text-foreground">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2.5"><Check className={plan.featured ? "mt-0.5 size-4 shrink-0 text-primary" : "mt-0.5 size-4 shrink-0 text-muted-foreground"} />{feature}</li>)}
            </ul>
            <Button asChild href="/signup" size="lg" variant={plan.featured ? "primary" : "secondary"} className="mt-8 w-full">{plan.cta}</Button>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-foreground">Compare plans</h2>
        <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr><th className="h-11 px-5 font-medium">Feature</th><th className="h-11 w-40 px-5 font-medium">Free</th><th className="h-11 w-40 px-5 font-medium text-primary">Paid</th></tr>
            </thead>
            <tbody>
              {rows.map(([feature, free, paid]) => (
                <tr key={feature} className="row-hover border-b border-border last:border-0">
                  <td className="h-12 px-5 text-foreground">{feature}</td>
                  <td className="h-12 px-5 text-muted-foreground"><Cell value={free} /></td>
                  <td className="h-12 px-5 font-medium text-foreground"><Cell value={paid} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">Questions about plans? <a href="/contact" className="font-medium text-primary hover:underline">Contact us</a>.</p>
      </section>
    </MarketingShell>
  );
}
