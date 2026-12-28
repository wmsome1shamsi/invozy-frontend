"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { BarChart3, CreditCard, FileText, LayoutDashboard, LogOut, ReceiptText, Settings, Sparkles, TrendingUp, UserCog, Wallet } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { cn } from "@/lib/utils";
import { getFirstAllowedPage, hasAnyPermission, isOwnerPermissionState } from "@/src/lib/customer/permissions";
import { isPaidPlan } from "@/src/lib/customer/plans";
import { authService } from "@/src/services/customer/auth.service";
import { formatDate } from "@/src/lib/customer/formatters";
import type { PermissionKey, Subscription, TeamPermissionsMeResponse } from "@/src/types/customer";

const navItems = [
  { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard, ownerOnly: true },
  { label: "Invoices", href: "/app/invoices", icon: FileText, permissions: ["invoices.view", "invoices.manage"] },
  { label: "Quotations", href: "/app/quotations", icon: ReceiptText, permissions: ["quotations.view", "quotations.manage"] },
  { label: "Expenses", href: "/app/expenses", icon: Wallet, permissions: ["expenses.view", "expenses.manage"] },
  { label: "Income", href: "/app/income", icon: TrendingUp, permissions: ["income_dashboard.view"] },
  { label: "Financial reports", href: "/app/financial-reports", icon: BarChart3, permissions: ["income_dashboard.view"] },
  { label: "Team", href: "/app/team", icon: UserCog, ownerOnly: true },
  { label: "Subscription", href: "/app/subscription", icon: CreditCard },
  { label: "Settings", href: "/app/settings", icon: Settings, permissions: ["settings.manage"] },
] satisfies Array<{ label: string; href: string; icon: typeof LayoutDashboard; permissions?: PermissionKey[]; ownerOnly?: boolean }>;

const mobileNavItems = [
  { label: "Home", href: "/app/dashboard", icon: LayoutDashboard, ownerOnly: true },
  { label: "Invoices", href: "/app/invoices", icon: FileText, permissions: ["invoices.view", "invoices.manage"] },
  { label: "Quotes", href: "/app/quotations", icon: ReceiptText, permissions: ["quotations.view", "quotations.manage"] },
  { label: "Expenses", href: "/app/expenses", icon: Wallet, permissions: ["expenses.view", "expenses.manage"] },
  { label: "Settings", href: "/app/settings", icon: Settings, permissions: ["settings.manage"] },
] satisfies Array<{ label: string; href: string; icon: typeof LayoutDashboard; permissions?: PermissionKey[]; ownerOnly?: boolean }>;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function canShowItem(item: { ownerOnly?: boolean; permissions?: PermissionKey[]; href?: string }, permissions: TeamPermissionsMeResponse) {
  if (isOwnerPermissionState(permissions)) return true;
  if (item.ownerOnly || item.href === "/app/subscription") return false;
  return item.permissions ? hasAnyPermission(permissions, item.permissions) : true;
}

export function Sidebar({ subscription, permissions, onNavigate }: { subscription?: Subscription; permissions: TeamPermissionsMeResponse; onNavigate?: () => void }) {
  const plan = subscription?.planType;
  const pathname = usePathname();
  const router = useRouter();
  const isOwner = isOwnerPermissionState(permissions);
  const homeHref = isOwner ? "/app/dashboard" : getFirstAllowedPage(permissions);
  const logout = async () => {
    await authService.logout();
    router.replace("/login");
  };
  const visible = navItems.filter((item) => canShowItem(item, permissions));
  const groups = [
    { label: "Workspace", items: visible.filter((item) => ["/app/dashboard", "/app/invoices", "/app/quotations", "/app/expenses"].includes(item.href)) },
    { label: "Insights", items: visible.filter((item) => ["/app/income", "/app/financial-reports"].includes(item.href)) },
    { label: "Account", items: visible.filter((item) => ["/app/team", "/app/subscription", "/app/settings"].includes(item.href)) },
  ].filter((group) => group.items.length);
  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center px-5">
        <BrandLogo href={homeHref} surface="dark" className="[&_img]:h-9" />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2" aria-label="Workspace">
        {groups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-3 pb-1.5 text-[11px] font-medium text-sidebar-muted">{group.label}</p>
            <div className="grid gap-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                      active && "bg-sidebar-active text-white hover:bg-sidebar-active",
                    )}
                  >
                    {active ? <span className="absolute -left-3 top-1.5 h-6 w-[3px] rounded-r-full bg-[#2ed3bf]" aria-hidden="true" /> : null}
                    <item.icon className={cn("size-[18px] shrink-0 text-sidebar-muted transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-white motion-reduce:transform-none", !active && "group-hover:scale-110", active && "text-[#2ed3bf] group-hover:text-[#2ed3bf]")} />
                    <span className="min-w-0 truncate transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="grid gap-2 border-t border-white/[0.08] p-3">
        {subscription && plan ? (
          <div className="rounded-lg bg-white/[0.05] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-sidebar-muted">Current plan</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", isPaidPlan(plan) ? "bg-[#2ed3bf]/15 text-[#5fe3d2]" : "bg-white/10 text-sidebar-foreground")}>{plan.charAt(0) + plan.slice(1).toLowerCase()}</span>
            </div>
            <p className="tabular mt-1.5 text-sm font-medium text-white">
              {isPaidPlan(plan)
                ? subscription.renewalDate ? `Renews ${formatDate(subscription.renewalDate)}` : "Unlimited invoices"
                : `${subscription.lifetimeInvoiceCount} of ${subscription.freeInvoiceLimit} invoices used`}
            </p>
            {isOwner && plan === "FREE" ? (
              <Link href="/app/subscription" onClick={onNavigate} className="mt-3 flex h-8 items-center justify-center gap-2 rounded-md bg-[#2ed3bf] text-[13px] font-semibold text-[#06231f] transition-colors hover:bg-[#5fe3d2]">
                <Sparkles className="size-3.5" />Upgrade plan
              </Link>
            ) : null}
          </div>
        ) : null}
        <button className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-white/[0.06] hover:text-white" type="button" onClick={logout}>
          <LogOut className="size-[18px] text-sidebar-muted" />
          Log out
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomNav({ permissions }: { permissions: TeamPermissionsMeResponse }) {
  const pathname = usePathname();
  const items = mobileNavItems.filter((item) => canShowItem(item, permissions)).slice(0, 5);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium text-muted-foreground transition-colors active:bg-muted",
                active && "text-primary",
              )}
            >
              <item.icon className="size-5 transition-transform duration-200 group-active:scale-90 motion-reduce:transform-none" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
