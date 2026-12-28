"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ROUTES } from "@/lib/constants";
import { MobileAdminMenu } from "./sidebar";

function titleCase(value: string) {
  const text = value.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function crumbs(pathname: string) {
  const parts = pathname.split("/").filter(Boolean).slice(1);
  if (!parts.length) return [{ label: "Dashboard", href: ROUTES.dashboard as string, key: ROUTES.dashboard as string }];
  return parts.map((part, index) => {
    const path = `/admin/${parts.slice(0, index + 1).join("/")}`;
    const href = path === "/admin/blog" ? "/admin/blog/posts" : path;
    const previous = parts[index - 1];
    const isId = /\d/.test(part);
    const label = isId ? (previous === "users" ? "User details" : "Details") : part === "ai-usage" ? "AI usage" : titleCase(part);
    return { label, href, key: path };
  });
}

export function AdminHeader() {
  const pathname = usePathname();
  const trail = crumbs(pathname);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
      <MobileAdminMenu />
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        {trail.map((crumb, index) => (
          <span key={crumb.key} className="flex min-w-0 items-center gap-1.5">
            {index > 0 ? <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" /> : null}
            {index === trail.length - 1 ? (
              <span className="truncate font-medium text-foreground">{crumb.label}</span>
            ) : (
              <Link href={crumb.href} className="truncate text-muted-foreground transition-colors hover:text-foreground">{crumb.label}</Link>
            )}
          </span>
        ))}
      </nav>
      <ThemeToggle compact />
    </header>
  );
}
