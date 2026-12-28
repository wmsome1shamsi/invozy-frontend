"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { MobileBottomNav, Sidebar } from "@/components/layout/sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { getStoredUserInfo, getUserToken } from "@/lib/auth";
import { userInfoToProfile } from "@/src/lib/customer/normalize";
import { canAccessCustomerPath, getFirstAllowedPage, isOwnerPermissionState } from "@/src/lib/customer/permissions";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { useHydrated } from "@/src/hooks/useHydrated";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const mounted = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const permissions = useWorkspacePermissions();
  const isOwner = isOwnerPermissionState(permissions.data);
  const subscription = useSubscription(isOwner);
  const user = useMemo(() => userInfoToProfile(getStoredUserInfo(), subscription.data?.subscription), [subscription.data?.subscription]);

  useEffect(() => {
    if (!mounted) return;
    if (!getUserToken()) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [mounted, pathname, router]);

  useEffect(() => {
    const handleExpired = () => router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    window.addEventListener("invorights-user-session-expired", handleExpired);
    return () => window.removeEventListener("invorights-user-session-expired", handleExpired);
  }, [pathname, router]);

  useEffect(() => {
    if (!mounted || !permissions.data) return;
    if (!canAccessCustomerPath(pathname, permissions.data)) {
      router.replace(getFirstAllowedPage(permissions.data));
    }
  }, [mounted, pathname, permissions.data, router]);

  if (!mounted || !getUserToken()) {
    return <ShellMessage>Redirecting to sign in…</ShellMessage>;
  }

  if (permissions.isLoading) {
    return <ShellMessage>Loading your workspace…</ShellMessage>;
  }

  if (permissions.isError || !permissions.data) {
    return <ShellMessage busy={false}>We couldn&apos;t load your workspace. Refresh the page to try again.</ShellMessage>;
  }

  if (!canAccessCustomerPath(pathname, permissions.data)) {
    return <ShellMessage>Redirecting…</ShellMessage>;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        <Sidebar subscription={subscription.data?.subscription} permissions={permissions.data} />
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" aria-label="Close navigation" onClick={() => setOpen(false)} type="button" />
            <motion.div className="relative h-full" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ duration: 0.2 }}>
              <Sidebar subscription={subscription.data?.subscription} permissions={permissions.data} onNavigate={() => setOpen(false)} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="min-w-0 lg:pl-64">
        <TopNavbar user={user} onMenuClick={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          {children}
        </main>
        <MobileBottomNav permissions={permissions.data} />
      </div>
    </div>
  );
}

function ShellMessage({ children, busy = true }: { children: React.ReactNode; busy?: boolean }) {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        {busy ? <span className="size-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" aria-hidden="true" /> : null}
        {children}
      </div>
    </main>
  );
}
