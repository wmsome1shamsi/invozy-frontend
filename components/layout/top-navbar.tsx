"use client";

import { ChevronRight, Menu, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { UserProfile } from "@/src/types/customer";

const routeTitles = [
  ["/app/dashboard", "Dashboard"],
  ["/app/invoices", "Invoices"],
  ["/app/quotations", "Quotations"],
  ["/app/expenses", "Expenses"],
  ["/app/income", "Income"],
  ["/app/financial-reports", "Financial reports"],
  ["/app/team", "Team"],
  ["/app/subscription", "Subscription"],
  ["/app/settings", "Settings"],
] as const;

function subPageLabel(pathname: string, base: string) {
  const rest = pathname.slice(base.length).split("/").filter(Boolean);
  if (!rest.length) return null;
  if (rest[0] === "new") return "New";
  if (rest.at(-1) === "edit") return "Edit";
  if (base === "/app/settings") return rest[0].charAt(0).toUpperCase() + rest[0].slice(1);
  return "Details";
}

export function TopNavbar({ user, onMenuClick }: { user: UserProfile; onMenuClick: () => void }) {
  const pathname = usePathname();
  const initials = user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const match = routeTitles.find(([href]) => pathname === href || pathname.startsWith(`${href}/`));
  const title = match?.[1] ?? "Workspace";
  const sub = match ? subPageLabel(pathname, match[0]) : null;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
      <button type="button" className="grid size-9 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground lg:hidden" onClick={onMenuClick} aria-label="Open navigation">
        <Menu className="size-[18px]" />
      </button>
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        {sub && match ? (
          <>
            <Link href={match[0]} className="truncate text-muted-foreground transition-colors hover:text-foreground">{title}</Link>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" />
            <span className="truncate font-medium text-foreground">{sub}</span>
          </>
        ) : (
          <span className="truncate font-medium text-foreground">{title}</span>
        )}
      </nav>
      <div className="flex items-center gap-2">
        <ThemeToggle compact />
        <Link href="/app/settings/profile" aria-label="View and edit profile" className="flex items-center gap-2.5 rounded-lg p-1 pr-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:pr-3">
          {user.avatarUrl ? (
            <div className="size-8 rounded-full bg-cover bg-center ring-1 ring-border" style={{ backgroundImage: `url("${user.avatarUrl}")` }} aria-hidden="true" />
          ) : (
            <div className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials || <UserRound className="size-4" />}</div>
          )}
          <div className="hidden min-w-0 text-left leading-tight sm:block">
            <p className="max-w-40 truncate text-sm font-medium">{user.name}</p>
            <p className="max-w-40 truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
