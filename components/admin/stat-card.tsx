"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/common/ui";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

export function StatCard({ label, value, change, comparison, icon: Icon, currency = false, percent = false }: { label: string; value: number; change?: number; comparison?: string; icon: LucideIcon; currency?: boolean; percent?: boolean }) {
  const positive = (change ?? 0) >= 0;
  return (
    <Card className="hover-lift group">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground transition-[color,transform] duration-300 group-hover:scale-110 group-hover:text-primary motion-reduce:transform-none" />
      </div>
      <p className="tabular mt-3 text-[28px] font-semibold leading-none tracking-tight text-foreground">{currency ? formatCurrency(value) : percent ? `${formatNumber(value)}%` : formatNumber(value)}</p>
      {change !== undefined ? (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium", positive ? "bg-success/10 text-success" : "bg-error/10 text-error")}>
            {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(change)}%
          </span>
          <span className="text-muted-foreground">{comparison}</span>
        </div>
      ) : null}
    </Card>
  );
}
