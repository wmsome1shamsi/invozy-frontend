import type { Metadata } from "next";
import { ArrowRight, BarChart3, Check, ChevronDown, FileText, Link2, Mail, ReceiptText, Sparkles, WalletCards } from "lucide-react";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { ContactForm } from "@/components/marketing/contact-form";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { absoluteUrl, buildMetadata, siteName } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "InvoRights: invoices, quotes and payments for small businesses",
  description: "Create invoices and quotes, take payments online, track expenses and see your income in one place. Start free with InvoRights.",
  path: "/",
});

const capabilities = [
  { icon: FileText, title: "Invoices that look the part", body: "Line items, tax, due dates and notes laid out on a clean page. Download a PDF or share a link." },
  { icon: ReceiptText, title: "Quotes that become invoices", body: "Send a quote, and when the client says yes, turn it into an invoice without retyping a thing." },
  { icon: Link2, title: "Get paid online", body: "Add a payment link to any invoice. When the client pays, the invoice is marked paid for you." },
  { icon: Sparkles, title: "Draft with AI", body: "Describe the job in a sentence. InvoRights fills in the client, items and prices for you to review." },
  { icon: WalletCards, title: "Expenses alongside income", body: "Log what you spend as it happens, so profit isn't a guess at the end of the month." },
  { icon: BarChart3, title: "Reports you can read", body: "Income, expenses and savings by month, without building a spreadsheet." },
] as const;

const steps = [
  { title: "Create your account", body: "Sign up free and add your business details once. They appear on every document." },
  { title: "Send an invoice or quote", body: "Start from scratch or an AI draft, check the numbers, and send it to your client." },
  { title: "Get paid and see where you stand", body: "Clients pay through the link, and your income and reports update on their own." },
] as const;

const faqs = [
  { question: "Is there a free plan?", answer: "Yes. The free plan includes 5 invoices, 2 AI drafts, unlimited quotations and 10 expenses a month, with PDF export and tax support. No card needed." },
  { question: "What does the paid plan add?", answer: "Unlimited invoices, AI drafts and expenses, online payment links, the income dashboard and financial reports with charts. It's $15 a month." },
  { question: "Can my clients pay online?", answer: "On the paid plan, every invoice can have a payment link. Your client pays by card through a secure checkout, and the invoice is marked paid automatically." },
  { question: "Can I add my team?", answer: "Yes. Invite teammates by email and choose what each person can see and do, such as creating invoices or viewing reports." },
  { question: "Can I cancel any time?", answer: "Yes. You can cancel from the subscription page in your account whenever you like." },
] as const;

const bars = [["Jan", 55, 23], ["Feb", 73, 32], ["Mar", 64, 27], ["Apr", 91, 36], ["May", 82, 32], ["Jun", 100, 40]] as const;

function InvoicePreview() {
  return (
    <div className="group/hero relative mx-auto w-full max-w-[520px]">
      <div className="hover-tilt rounded-xl border border-border bg-card p-6 shadow-pop sm:p-8 sm:pt-12">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-foreground">Northwind Studio</p>
            <p className="mt-0.5 text-xs text-muted-foreground">hello@northwind.studio</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Invoice</p>
            <p className="tabular text-sm font-semibold text-foreground">INV-1024</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-border py-4 text-xs">
          <div><p className="text-muted-foreground">Billed to</p><p className="mt-1 font-medium text-foreground">Acme Corporation</p></div>
          <div className="text-right"><p className="text-muted-foreground">Due</p><p className="tabular mt-1 font-medium text-foreground">Jan 14, 2027</p></div>
        </div>
        <div className="tabular mt-4 grid gap-2.5 text-sm">
          {[["Brand identity", "$1,800.00"], ["Website design, 3 pages", "$450.00"], ["Revisions", "$150.00"]].map(([item, amount]) => (
            <div key={item} className="-mx-2 flex justify-between gap-4 rounded-md px-2 py-0.5 transition-colors duration-200 hover:bg-muted"><span className="text-muted-foreground">{item}</span><span className="text-foreground">{amount}</span></div>
          ))}
        </div>
        <div className="tabular mt-4 flex items-baseline justify-between border-t border-border pt-4">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="text-2xl font-semibold text-foreground">$2,400.00</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-pop transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:absolute sm:-right-6 sm:-top-8 sm:mt-0 sm:group-hover/hero:-translate-y-1.5 sm:group-hover/hero:translate-x-1.5 motion-reduce:transform-none">
        <span className="grid size-8 place-items-center rounded-full bg-success/12 text-success"><Check className="size-4" /></span>
        <div>
          <p className="text-sm font-medium text-foreground">Paid online</p>
          <p className="text-xs text-muted-foreground">Acme Corporation · just now</p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const softwareJson = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteName,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: absoluteUrl("/"),
    description: "Invoice, quotation, expense, and financial reporting software for small businesses.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  const faqJson = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
  };

  return (
    <MarketingShell>
      <JsonLd value={softwareJson} />
      <JsonLd value={faqJson} />

      <section className="border-b border-border">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-20">
          <div className="min-w-0">
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] text-foreground sm:text-5xl lg:text-[56px]">Send the invoice. Get paid. Know where you stand.</h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">InvoRights handles invoices, quotes, online payments and expenses for small businesses, and shows you what you actually earned.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild href="/signup" size="lg">Start free <ArrowRight /></Button>
              <Button asChild href="/pricing" size="lg" variant="secondary">See pricing</Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Free plan, no card needed.</p>
          </div>
          <InvoicePreview />
        </div>
      </section>

      <section id="features" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold text-foreground">Everything between &ldquo;job done&rdquo; and &ldquo;money in&rdquo;</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">The paperwork side of running a business, in one place instead of five.</p>
          </div>
          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((item) => (
              <article key={item.title} className="group">
                <span className="icon-tile grid size-10 place-items-center rounded-lg border border-border bg-card text-primary"><item.icon className="size-5" /></span>
                <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="reports-preview" className="scroll-mt-20 border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold text-foreground">See what you earned, not just what you billed</h2>
            <p className="mt-3 max-w-lg text-base leading-7 text-muted-foreground">Paid invoices and logged expenses come together in monthly reports, so you can see income, spending and what you kept.</p>
            <ul className="mt-6 grid gap-3 text-sm text-foreground">
              {["Income from paid invoices, updated as clients pay", "Expenses by month next to income", "Net savings and how much of your income you kept"].map((item) => (
                <li key={item} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{item}</li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted-foreground">Reports are included in the paid plan.</p>
          </div>
          <div className="rounded-xl border border-border bg-background p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Net savings, last 6 months</p>
                <p className="tabular mt-1 text-3xl font-semibold text-foreground">$14,200</p>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" />Income</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" />Expenses</span>
              </div>
            </div>
            <div className="mt-6 flex h-52 items-end gap-3 border-b border-border pb-3 sm:gap-5" aria-hidden="true">
              {bars.map(([month, income, expense], index) => (
                <div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="flex h-44 w-full items-end justify-center gap-1">
                    <span className="animate-graph-rise w-full max-w-4 rounded-t bg-primary" style={{ height: `${income}%`, animationDelay: `${index * 70}ms` }} />
                    <span className="animate-graph-rise w-full max-w-4 rounded-t bg-accent/80" style={{ height: `${expense}%`, animationDelay: `${index * 70 + 60}ms` }} />
                  </div>
                  <span className="text-xs text-muted-foreground">{month}</span>
                </div>
              ))}
            </div>
            <div className="tabular mt-4 grid grid-cols-3 gap-4 text-sm">
              <div><p className="text-muted-foreground">Income</p><p className="mt-0.5 font-medium text-foreground">$18,400</p></div>
              <div><p className="text-muted-foreground">Expenses</p><p className="mt-0.5 font-medium text-foreground">$4,200</p></div>
              <div><p className="text-muted-foreground">Kept</p><p className="mt-0.5 font-medium text-foreground">77%</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="max-w-xl text-3xl font-semibold text-foreground">Up and running in an afternoon</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="group relative border-t border-border pt-6 before:absolute before:-top-px before:left-0 before:h-0.5 before:w-0 before:bg-primary before:transition-[width] before:duration-500 before:ease-[cubic-bezier(0.22,1,0.36,1)] hover:before:w-full">
                <span className="tabular text-sm font-medium text-primary">Step {index + 1}</span>
                <h3 className="mt-2 text-base font-semibold text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-20 border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold text-foreground">Start free. Upgrade when it pays for itself.</h2>
            <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">One paid plan, billed monthly. Cancel any time.</p>
            <Button asChild href="/pricing" variant="secondary" className="mt-6">Compare plans</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <article className="hover-lift rounded-xl border border-border bg-background p-6">
              <p className="text-sm font-medium text-foreground">Free</p>
              <p className="tabular mt-3 text-4xl font-semibold text-foreground">$0</p>
              <ul className="mt-5 grid gap-2.5 text-sm text-muted-foreground">
                {["5 invoices", "Unlimited quotations", "10 expenses a month", "PDF export and tax"].map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{item}</li>)}
              </ul>
              <Button asChild href="/signup" variant="secondary" className="mt-6 w-full">Start free</Button>
            </article>
            <article className="hover-lift rounded-xl border-2 border-primary bg-background p-6">
              <p className="text-sm font-medium text-primary">Paid</p>
              <p className="tabular mt-3 text-4xl font-semibold text-foreground">$15<span className="text-base font-normal text-muted-foreground"> / month</span></p>
              <ul className="mt-5 grid gap-2.5 text-sm text-foreground">
                {["Unlimited invoices and AI drafts", "Online payment links", "Income dashboard", "Financial reports"].map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{item}</li>)}
              </ul>
              <Button asChild href="/signup" className="mt-6 w-full">Get started</Button>
            </article>
          </div>
        </div>
      </section>

      <section id="faqs" className="scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold text-foreground">Questions</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">Something else? <a href="#contact" className="font-medium text-primary hover:underline">Send us a message</a>.</p>
          </div>
          <div className="divide-y divide-border border-y border-border">
            {faqs.map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-foreground transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180 group-hover:text-primary" />
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-20 border-t border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold text-foreground">Talk to us</h2>
            <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">Questions about billing, setup or whether InvoRights fits how you work. We reply within one business day.</p>
            <a href="mailto:support@invorights.com" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary"><Mail className="size-4 text-muted-foreground" />support@invorights.com</a>
          </div>
          <div className="rounded-xl border border-border bg-background p-6">
            <ContactForm />
          </div>
        </div>
      </section>

      <section className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold text-white">Send your next invoice with InvoRights</h2>
            <p className="mt-2 text-base text-sidebar-muted">Free to start. Takes a couple of minutes.</p>
          </div>
          <Button asChild href="/signup" size="lg" className="bg-[#2ed3bf] text-[#0c2f2c] hover:bg-[#5fe3d2]">Create free account <ArrowRight /></Button>
        </div>
      </section>
    </MarketingShell>
  );
}
