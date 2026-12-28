import type { Metadata } from "next";
import { MarketingIntro, MarketingShell } from "@/components/marketing/marketing-shell";
import { Button } from "@/components/ui/button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About InvoRights Billing Software",
  description: "Learn how InvoRights helps businesses manage invoices, quotes, expenses, subscriptions, and reports. See the product story today.",
  path: "/about",
});

const principles = [
  { title: "Clear over clever", body: "Every screen answers one question: what do I need to send, what's been paid, and what's left." },
  { title: "Your numbers, checked by you", body: "AI drafts save typing, but nothing goes to a client until you've reviewed it." },
  { title: "Fair pricing", body: "A useful free plan, and one paid plan with no add-ons or per-seat surprises." },
] as const;

export default function AboutPage() {
  return (
    <MarketingShell>
      <MarketingIntro title="Billing software for people who'd rather be doing the work" description="InvoRights is built for freelancers and small teams who want invoicing, payments and bookkeeping basics handled in one calm place, without the weight of full accounting software." />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold text-foreground">What we care about</h2>
        <div className="mt-8 grid gap-10 md:grid-cols-3">
          {principles.map((item) => (
            <div key={item.title} className="border-t border-border pt-6">
              <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-3 sm:flex-row">
          <Button asChild href="/signup" size="lg">Start free</Button>
          <Button asChild href="/contact" size="lg" variant="secondary">Contact us</Button>
        </div>
      </section>
    </MarketingShell>
  );
}
