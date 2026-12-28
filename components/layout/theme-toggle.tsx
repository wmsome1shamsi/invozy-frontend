"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/src/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { handleRadioGroupKeys, radioTabIndex } from "@/src/lib/a11y";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useHydrated();

  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5" role="radiogroup" aria-label="Color theme" onKeyDown={handleRadioGroupKeys}>
      {themes.map((item, index) => {
        const active = mounted && theme === item.value;

        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={radioTabIndex(active, index, mounted && themes.some((option) => option.value === theme))}
            className={cn(
              "inline-flex h-7 pointer-coarse:h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              active && "bg-muted text-foreground",
              compact && "w-7 px-0 pointer-coarse:w-9",
            )}
            onClick={() => setTheme(item.value)}
            aria-label={`Use ${item.label} theme`}
            title={item.label}
          >
            <item.icon className="size-3.5" aria-hidden="true" />
            {!compact ? <span className="hidden sm:inline">{item.label}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
