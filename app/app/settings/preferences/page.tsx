"use client";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";

export default function PreferencesPage() {
  return (
    <div className="grid gap-6">
      <PageHeader title="Preferences" description="Personalize how the workspace looks on this device." />
      <Card className="flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Appearance</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Use light or dark mode, or follow your system setting.</p>
        </div>
        <ThemeToggle />
      </Card>
    </div>
  );
}
