import type { Metadata } from "next";
import { Mail, MessageSquareText } from "lucide-react";
import { ContactForm } from "@/components/marketing/contact-form";
import { MarketingIntro, MarketingShell } from "@/components/marketing/marketing-shell";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact InvoRights Support Team",
  description: "Contact InvoRights for product, billing, onboarding, or account questions. Send a message and get help with your workflow.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <MarketingShell>
      <MarketingIntro title="Talk to us" description="Questions about billing, your account, or whether InvoRights fits how you work. We reply within one business day." />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="grid content-start gap-6">
          <div className="flex gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary"><Mail className="size-5" /></span>
            <div><p className="font-medium text-foreground">Email</p><a href="mailto:support@invorights.com" className="mt-0.5 block text-sm text-muted-foreground hover:text-primary">support@invorights.com</a></div>
          </div>
          <div className="flex gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-primary"><MessageSquareText className="size-5" /></span>
            <div><p className="font-medium text-foreground">Support hours</p><p className="mt-0.5 text-sm text-muted-foreground">Monday to Friday</p></div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-6"><ContactForm /></div>
      </section>
    </MarketingShell>
  );
}
