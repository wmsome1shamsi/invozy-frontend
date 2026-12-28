import type { Metadata } from "next";
import { BarChart3, CreditCard, FileText, Percent, ReceiptText, Sparkles, Users, Wallet } from "lucide-react";
import { MarketingIntro, MarketingShell } from "@/components/marketing/marketing-shell";
import { Button } from "@/components/ui/button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Invoice Software Features for Businesses",
  description: "Explore InvoRights features for invoices, quotes, GST, expenses, payments, and reports. Build a clearer billing workflow today.",
  path: "/features",
});

const features = [
  { title: "Invoices", icon: FileText, body: "Create, edit and download invoices as PDFs. Filter by status, spot overdue ones, and mark them paid.", plan: "Free" },
  { title: "AI drafts", icon: Sparkles, body: "Describe the work in plain words and get a draft invoice to review. Prices are never made up: you confirm every number.", plan: "Free" },
  { title: "Quotations", icon: ReceiptText, body: "Send quotes and convert accepted ones straight into invoices.", plan: "Free" },
  { title: "Tax and GST", icon: Percent, body: "Set your default tax rate once and it's applied to new invoices and quotes.", plan: "Free" },
  { title: "Expenses", icon: Wallet, body: "Record spending with a category and date so it shows up next to your income.", plan: "Free" },
  { title: "Online payments", icon: CreditCard, body: "Add a payment link to any invoice and share it by email or WhatsApp. Paid invoices update automatically.", plan: "Paid" },
  { title: "Income and reports", icon: BarChart3, body: "Monthly income, expenses and savings in charts you can read at a glance.", plan: "Paid" },
  { title: "Team access", icon: Users, body: "Invite teammates and decide what each person can see and do.", plan: "Paid" },
] as const;

export default function FeaturesPage() {
  return (
    <MarketingShell>
      <MarketingIntro title="What you can do with InvoRights" description="Everything from the first quote to the final payment, plus a clear view of how the business is doing." />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ title, icon: Icon, body, plan }) => (
            <article key={title} className="group bg-card p-6 transition-colors duration-300 hover:bg-muted/60">
              <div className="flex items-center justify-between">
                <Icon className="size-5 text-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:scale-110 motion-reduce:transform-none" />
                {plan === "Paid" ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Paid plan</span> : null}
              </div>
              <h2 className="mt-5 text-base font-semibold text-foreground">{title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Button asChild href="/signup" size="lg">Start free</Button>
          <Button asChild href="/pricing" size="lg" variant="secondary">Compare plans</Button>
        </div>
      </section>
    </MarketingShell>
  );
}
