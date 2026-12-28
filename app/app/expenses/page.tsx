"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { MetricStrip } from "@/components/shared/metric-strip";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/common/toast";
import { useCreateExpense } from "@/src/hooks/customer/useExpenses";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { amountToCents, centsToAmount } from "@/src/lib/customer/normalize";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { hasPermission } from "@/src/lib/customer/permissions";
import { financialService } from "@/src/services/customer/financial.service";

const categories = ["Software", "Travel", "Marketing", "Office"];
const today = () => new Date().toISOString().slice(0, 10);
const emptyForm = () => ({ amount: "", category: "Software", expenseDate: today(), note: "" });

export default function ExpensesPage() {
  const toast = useToast();
  const permissions = useWorkspacePermissions();
  const canManageExpenses = hasPermission(permissions.data, "expenses.manage");
  const canViewFinance = hasPermission(permissions.data, "income_dashboard.view");
  const createExpense = useCreateExpense();
  const summary = useQuery({ queryKey: ["customer", "finance-summary"], queryFn: () => financialService.summary(), enabled: canViewFinance });
  const [adding, setAdding] = useState(canManageExpenses);
  const [form, setForm] = useState(emptyForm);
  const [touched, setTouched] = useState(false);

  const amount = Number(form.amount);
  const errors = {
    amount: !form.amount ? "Enter an amount." : !(amount > 0) ? "Amount must be greater than zero." : undefined,
    expenseDate: !form.expenseDate ? "Choose the date of the expense." : undefined,
  };
  const valid = !errors.amount && !errors.expenseDate;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!valid) return;
    try {
      await createExpense.mutateAsync({
        amountCents: amountToCents(amount),
        category: form.category,
        expenseDate: form.expenseDate,
        note: form.note,
      });
      toast(`Expense of ${formatCurrency(amount)} saved.`, "success");
      setForm(emptyForm());
      setTouched(false);
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Expenses"
        description={summary.data ? `Spending for ${formatDate(summary.data.fromDate)} – ${formatDate(summary.data.toDate)}.` : "Record what your business spends."}
        actions={canManageExpenses && !adding ? <Button onClick={() => setAdding(true)}><Plus />Add expense</Button> : null}
      />

      {canViewFinance ? (
        <MetricStrip
          loading={summary.isLoading}
          metrics={[
            { label: "Expenses", dot: "bg-accent", value: summary.data ? formatCurrency(centsToAmount(summary.data.expensesCents)) : "—", hint: "Recorded this period" },
            { label: "Income", dot: "bg-success", value: summary.data ? formatCurrency(centsToAmount(summary.data.incomeCents)) : "—", hint: "From paid invoices" },
            { label: "Net savings", dot: "bg-primary", value: summary.data ? formatCurrency(centsToAmount(summary.data.savingsCents)) : "—", hint: "Income minus expenses" },
          ]}
        />
      ) : null}

      {canManageExpenses && adding ? (
        <Card className="p-0">
          <form onSubmit={save} noValidate>
            <CardHeader className="mb-0 flex-row items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div>
                <CardTitle>New expense</CardTitle>
                <CardDescription>Saved expenses are included in your finance summary right away.</CardDescription>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Close form" onClick={() => setAdding(false)}><X /></Button>
            </CardHeader>
            <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1.5fr]">
              <Field label="Amount" error={touched ? errors.amount : undefined}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                  <Input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" className="tabular pl-7" aria-invalid={touched && Boolean(errors.amount)} value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} />
                </div>
              </Field>
              <Field label="Category">
                <Select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </Select>
              </Field>
              <Field label="Date" error={touched ? errors.expenseDate : undefined}>
                <Input type="date" max={today()} aria-invalid={touched && Boolean(errors.expenseDate)} value={form.expenseDate} onChange={(event) => setForm((current) => ({ ...current, expenseDate: event.target.value }))} />
              </Field>
              <Field label="Note (optional)">
                <Input placeholder="e.g. Figma annual plan" value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} />
              </Field>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => { setForm(emptyForm()); setTouched(false); }}>Clear</Button>
              <Button type="submit" isLoading={createExpense.isPending}>Save expense</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {!canManageExpenses && !canViewFinance ? (
        <Card className="py-12 text-center">
          <p className="text-sm font-medium">You can view expenses but not add them.</p>
          <p className="mt-1 text-sm text-muted-foreground">Ask your workspace owner for expense access.</p>
        </Card>
      ) : null}
    </div>
  );
}
