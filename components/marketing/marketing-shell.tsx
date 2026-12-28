import Link from "next/link";
import { Menu } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

const links = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Blog", "/blog"],
  ["About", "/about"],
  ["Contact", "/contact"],
] as const;

const footerGroups = [
  { title: "Product", links: [["Features", "/features"], ["Pricing", "/pricing"], ["Questions", "/#faqs"]] },
  { title: "Company", links: [["About", "/about"], ["Blog", "/blog"], ["Contact", "/contact"]] },
  { title: "Account", links: [["Log in", "/login"], ["Create account", "/signup"]] },
] as const;

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo />
          <nav aria-label="Main" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className="link-draw py-1.5 hover:text-foreground">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><ThemeToggle compact /></div>
            <Button asChild href="/login" variant="ghost" className="hidden sm:inline-flex">Log in</Button>
            <Button asChild href="/signup">Start free</Button>
            <details className="group relative md:hidden">
              <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-input bg-card text-foreground [&::-webkit-details-marker]:hidden" aria-label="Open menu">
                <Menu className="size-4" />
              </summary>
              <nav aria-label="Mobile" className="absolute right-0 top-11 grid w-56 gap-0.5 rounded-xl border border-border bg-card p-1.5 shadow-pop">
                {links.map(([label, href]) => (
                  <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">{label}</Link>
                ))}
                <div className="my-1 border-t border-border" />
                <Link href="/login" className="rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">Log in</Link>
              </nav>
            </details>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
          <div>
            <BrandLogo />
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">Invoices, quotes, payments and expenses for small businesses.</p>
          </div>
          {footerGroups.map((group) => (
            <div key={group.title}>
              <p className="text-sm font-medium text-foreground">{group.title}</p>
              <ul className="mt-3 grid gap-2.5 text-sm text-muted-foreground">
                {group.links.map(([label, href]) => (
                  <li key={href}><Link href={href} className="link-draw hover:text-foreground">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border">
          <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">© {new Date().getFullYear()} InvoRights. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

/** Heading block for marketing sub-pages. */
export function MarketingIntro({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight text-foreground sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">{description}</p>
        {children}
      </div>
    </section>
  );
}
