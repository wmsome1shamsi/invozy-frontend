"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, BarChart3, Bot, CreditCard, Gauge, LifeBuoy, LogOut, Menu, Newspaper, Shield, ShieldCheck, Tags, UserCog, Users, X } from "lucide-react";
import { useState } from "react";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAdmin, useLogout } from "@/hooks/useAdmin";
import { useToast } from "@/components/common/toast";

const sections = [
  { label: "Overview", items: [{ href: ROUTES.dashboard, label: "Dashboard", icon: Gauge }] },
  { label: "Customers", items: [{ href: ROUTES.users, label: "Users", icon: Users }, { href: ROUTES.subscriptions, label: "Subscriptions", icon: UserCog }, { href: ROUTES.billing, label: "Billing", icon: CreditCard }] },
  { label: "Content", items: [{ href: ROUTES.blogPosts, label: "Blog posts", icon: Newspaper }, { href: ROUTES.blogCategories, label: "Categories and tags", icon: Tags }] },
  { label: "Analytics", items: [{ href: ROUTES.analytics, label: "Revenue", icon: BarChart3 }, { href: ROUTES.aiUsage, label: "AI usage", icon: Bot }] },
  { label: "Trust and safety", items: [{ href: ROUTES.support, label: "Support", icon: LifeBuoy }, { href: ROUTES.moderation, label: "Moderation", icon: Shield }, { href: ROUTES.activityLogs, label: "Activity logs", icon: Activity }, { href: ROUTES.security, label: "Security", icon: ShieldCheck }] },
];

function roleLabel(role?: string) {
  if (role === "SUPER_ADMIN") return "Super admin";
  if (role === "ADMIN") return "Admin";
  return role ?? "";
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();
  const admin = useAdmin();
  const toast = useToast();
  const name = admin.data?.fullName || admin.data?.email || "Admin";
  const initials = name.split(/[\s@]/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        toast("Signed out.", "success");
        router.replace(ROUTES.login);
      },
    });
  };
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <Image src="/brand/invorights-logo-dark.png" alt="InvoRights" width={221} height={48} className="h-9 w-auto object-contain" priority />
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-sidebar-foreground">Admin</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2" aria-label="Admin">
        {sections.map((section) => (
          <div key={section.label} className="mb-5 last:mb-0">
            <p className="px-3 pb-1.5 text-[11px] font-medium text-sidebar-muted">{section.label}</p>
            <div className="grid gap-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                      active && "bg-sidebar-active text-white hover:bg-sidebar-active",
                    )}
                  >
                    {active ? <span className="absolute -left-3 top-1.5 h-6 w-[3px] rounded-r-full bg-[#2ed3bf]" aria-hidden="true" /> : null}
                    <Icon className={cn("size-[18px] shrink-0 text-sidebar-muted transition-[color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-white motion-reduce:transform-none", !active && "group-hover:scale-110", active && "text-[#2ed3bf] group-hover:text-[#2ed3bf]")} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 border-t border-white/[0.08] p-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#2ed3bf]/15 text-xs font-semibold text-[#5fe3d2]">{initials}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{name}</p>
          <p className="truncate text-xs text-sidebar-muted">{roleLabel(admin.data?.role)}</p>
        </div>
        <button type="button" className="grid size-9 place-items-center rounded-lg text-sidebar-muted transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50" onClick={handleLogout} disabled={logout.isPending} title="Sign out" aria-label="Sign out">
          <LogOut className="size-[18px]" />
        </button>
      </div>
    </div>
  );
}

export function AdminSidebar() {
  return <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block"><SidebarContent /></aside>;
}

export function MobileAdminMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="grid size-9 place-items-center rounded-lg border border-border bg-card text-muted-foreground lg:hidden" onClick={() => setOpen(true)} aria-label="Open admin navigation"><Menu className="size-[18px]" /></button>
      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close navigation overlay" className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.2 }} className="relative h-full w-64">
              <button className="absolute right-3 top-3.5 z-10 grid size-9 place-items-center rounded-lg text-sidebar-muted hover:bg-white/10 hover:text-white" onClick={() => setOpen(false)} aria-label="Close admin navigation"><X className="size-4" /></button>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
