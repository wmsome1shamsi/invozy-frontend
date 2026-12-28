"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Hash, Lock, Mail, Phone, Plus, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useToast } from "@/components/common/toast";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { calculateDocumentTotals } from "@/src/lib/customer/totals";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { getEntitlements } from "@/src/lib/customer/entitlements";
import { getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { countryCallingCodes, formatContactNo, parseContactNo } from "@/src/lib/customer/country-calling-codes";
import { invoiceToRequest, quotationToRequest } from "@/src/lib/customer/normalize";
import { useAiInvoiceDraft, useCreateInvoice, useInvoice, useUpdateInvoice } from "@/src/hooks/customer/useInvoices";
import { useSubscription } from "@/src/hooks/customer/useSubscription";
import { useCreateQuotation } from "@/src/hooks/customer/useQuotations";
import { useSettings } from "@/src/hooks/customer/useSettings";

const schema = z.object({
  clientName: z.string().min(2, "Client name is required."),
  clientEmail: z.email("Enter a valid email."),
  contactCountryCode: z.string().optional(),
  contactPhoneNumber: z.string().optional(),
  documentNumber: z.string(),
  issueDate: z.string().min(1, "Issue date is required."),
  dueDate: z.string().min(1, "Due date is required."),
  currency: z.string().min(3, "Currency is required."),
  notes: z.string().optional(),
  items: z.array(z.object({
    description: z.string().min(2, "Description is required."),
    quantity: z.number("Enter a quantity.").positive("Quantity must be positive."),
    unitPrice: z.number("Enter a price.").nonnegative("Price cannot be negative."),
    taxRate: z.number("Enter a tax rate.").min(0).max(100),
  })).min(1),
});


type FormValues = z.infer<typeof schema>;

const isoDate = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

export function DocumentForm({ type = "invoice", id, startWithAi = false }: { type?: "invoice" | "quotation"; id?: string; startWithAi?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const subscription = useSubscription();
  const settings = useSettings();
  const existingInvoice = useInvoice(id ?? "", type === "invoice" && Boolean(id));
  const createInvoice = useCreateInvoice();
  const updateInvoice = useUpdateInvoice();
  const createQuotation = useCreateQuotation();
  const aiDraft = useAiInvoiceDraft();
  const [aiOpen, setAiOpen] = useState(startWithAi && type === "invoice" && !id);
  const [aiPrompt, setAiPrompt] = useState("");
  const plan = subscription.data?.plan ?? "FREE";
  const usage = subscription.data?.usage ?? { invoicesUsedLifetime: 0, aiUsedLifetime: 0, expensesUsedThisMonth: 0 };
  const business = {
    name: settings.data?.businessName || "Your business",
    currency: settings.data?.baseCurrency ?? "USD",
    defaultTaxRate: settings.data?.defaultTaxRate ?? 0,
  };
  const entitlements = getEntitlements(plan, usage);
  const isInvoice = type === "invoice";
  const noun = isInvoice ? "invoice" : "quotation";
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      clientName: "",
      clientEmail: "",
      contactCountryCode: "+92",
      contactPhoneNumber: "",
      documentNumber: "",
      issueDate: id ? "" : isoDate(),
      dueDate: id ? "" : isoDate(isInvoice ? 14 : 30),
      currency: business.currency,
      notes: "",
      items: [{ description: "", quantity: 1, unitPrice: 0, taxRate: business.defaultTaxRate }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });
  const errors = form.formState.errors;

  useEffect(() => {
    if (!existingInvoice.data) return;
    const contact = parseContactNo(existingInvoice.data.client.phone);
    form.reset({
      clientName: existingInvoice.data.client.name,
      clientEmail: existingInvoice.data.client.email,
      contactCountryCode: contact.countryCode,
      contactPhoneNumber: contact.phoneNumber,
      documentNumber: existingInvoice.data.number,
      issueDate: existingInvoice.data.issueDate,
      dueDate: existingInvoice.data.dueDate,
      currency: existingInvoice.data.currency,
      notes: existingInvoice.data.notes ?? "",
      items: existingInvoice.data.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
      })),
    });
  }, [existingInvoice.data, form]);

  const formValues = useWatch({ control: form.control });
  const watchedItems = (formValues.items ?? []).map((item, index) => ({
    id: fields[index]?.id ?? String(index),
    description: item?.description ?? "",
    quantity: Number.isFinite(item?.quantity) ? item?.quantity ?? 0 : 0,
    unitPrice: Number.isFinite(item?.unitPrice) ? item?.unitPrice ?? 0 : 0,
    taxRate: Number.isFinite(item?.taxRate) ? item?.taxRate ?? 0 : 0,
  }));
  const currency = formValues.currency ?? business.currency;
  const totals = calculateDocumentTotals(watchedItems);

  const generateDraft = async () => {
    if (aiPrompt.trim().length < 10) {
      toast("Describe the work in a sentence or two first.", "warning");
      return;
    }
    try {
      const draft = await aiDraft.mutateAsync(aiPrompt.trim());
      if (draft.clientName) form.setValue("clientName", draft.clientName, { shouldDirty: true });
      if (draft.clientEmail) form.setValue("clientEmail", draft.clientEmail, { shouldDirty: true });
      if (draft.contactNo) {
        const contact = parseContactNo(draft.contactNo);
        form.setValue("contactCountryCode", contact.countryCode);
        form.setValue("contactPhoneNumber", contact.phoneNumber);
      }
      if (draft.currency) form.setValue("currency", draft.currency);
      if (draft.lineItems?.length) {
        form.setValue("items", draft.lineItems.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: (item.unitPriceCents ?? 0) / 100,
          taxRate: draft.taxRate ?? business.defaultTaxRate,
        })), { shouldDirty: true });
      }
      setAiOpen(false);
      toast(draft.message || "Draft filled in. Review every field before saving.", "success");
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      if (isInvoice) {
        const formattedContactNo = formatContactNo(values.contactCountryCode ?? "+92", values.contactPhoneNumber ?? "");
        if (!formattedContactNo) {
          form.setError("contactPhoneNumber", { message: "Contact number is required." });
          return;
        }
        const payload = invoiceToRequest({ ...values, contactNo: formattedContactNo });
        const saved = id ? await updateInvoice.mutateAsync({ id, payload }) : await createInvoice.mutateAsync(payload);
        toast(id ? "Invoice updated." : "Invoice created.", "success");
        router.push(`/app/invoices/${saved.id}`);
        return;
      }
      if (id) {
        toast("Quotations can't be edited after they're created.", "error");
        return;
      }
      const payload = quotationToRequest(values);
      const saved = await createQuotation.mutateAsync(payload);
      toast("Quotation created.", "success");
      router.push(`/app/quotations/${saved.id}`);
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    }
  });

  const backHref = id ? `/app/invoices/${id}` : isInvoice ? "/app/invoices" : "/app/quotations";
  const title = id ? `Edit ${formValues.documentNumber || "invoice"}` : `New ${noun}`;

  const issueDate = formValues.issueDate ?? "";
  const dueDate = formValues.dueDate ?? "";
  const termDays = issueDate && dueDate ? daysBetween(issueDate, dueDate) : null;
  const terms = isInvoice ? [0, 7, 14, 30] : [15, 30, 60];
  const setTerm = (days: number) => {
    if (!issueDate) return;
    form.setValue("dueDate", addDays(issueDate, days), { shouldDirty: true, shouldValidate: true });
  };
  const symbol = currencySymbol(currency);
  const filledItems = watchedItems.filter((item) => item.description.trim()).length;
  const addItem = () => append({ description: "", quantity: 1, unitPrice: 0, taxRate: business.defaultTaxRate });

  return (
    <form className="grid gap-6" onSubmit={submit} noValidate>
      <PageHeader
        title={title}
        description={id ? "Changes are saved to the existing invoice." : isInvoice ? "Fill in the details, or let AI draft it from a description." : "Send a priced proposal your client can accept."}
        actions={
          <>
            <Button asChild href={backHref} variant="secondary">Cancel</Button>
            <Button type="submit" isLoading={form.formState.isSubmitting} className="xl:hidden">{id ? "Save changes" : `Create ${noun}`}</Button>
          </>
        }
      />

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="@container min-w-0 overflow-hidden rounded-xl border border-border bg-card">
          {isInvoice && !id ? (
            entitlements.canUseAI ? (
              <div className={cn("border-b border-border", aiOpen ? "bg-primary/[0.04]" : "")}>
                {aiOpen ? (
                  <div className="grid gap-3 px-6 py-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-2 text-[15px] font-semibold"><Sparkles className="size-4 text-primary" />Draft with AI</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">Describe the client and the work. We&apos;ll fill in the form for you to review.</p>
                      </div>
                      <Button type="button" variant="ghost" size="icon" aria-label="Close AI draft" onClick={() => setAiOpen(false)}><X /></Button>
                    </div>
                    <Textarea
                      aria-label="Describe the invoice for AI"
                      autoFocus
                      value={aiPrompt}
                      onChange={(event) => setAiPrompt(event.target.value)}
                      placeholder="e.g. Invoice Acme Corp (billing@acme.com) for 12 hours of website development at $85/hour and a $1,200 logo design, 10% tax."
                      className="min-h-24 bg-card"
                      onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void generateDraft(); } }}
                    />
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-muted-foreground">Anything the description leaves out, like price or quantity, you&apos;ll need to add yourself. Press Ctrl + Enter to generate.</p>
                      <Button type="button" onClick={() => void generateDraft()} isLoading={aiDraft.isPending}><Sparkles />Generate draft</Button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setAiOpen(true)} className="group flex w-full items-center gap-3 px-6 py-3.5 text-left transition-colors hover:bg-primary/[0.04]">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Sparkles className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">Start from a description</span>
                      <span className="block text-xs text-muted-foreground">Tell AI what you did and for whom. It fills in the client and line items.</span>
                    </span>
                    <span className="rounded-md border border-primary/30 px-2.5 py-1 text-xs font-medium text-primary group-hover:bg-primary group-hover:text-primary-foreground">Draft with AI</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 border-b border-border px-6 py-3.5">
                <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground"><Lock className="size-4" /></span>
                <p className="min-w-0 flex-1 text-sm text-muted-foreground">You&apos;ve used your free AI drafts. Upgrade for unlimited drafts.</p>
                <Link href="/app/subscription" className="text-sm font-medium text-primary hover:underline">Upgrade</Link>
              </div>
            )
          ) : null}

          {/* Sheet head: who it's from, and the document's identity. */}
          <div className="grid gap-6 px-6 pb-6 pt-7 @2xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
            <div className="min-w-0">
              <p className="text-2xl font-semibold tracking-tight text-foreground">{isInvoice ? "Invoice" : "Quotation"}</p>
              <p className="mt-3 text-xs text-muted-foreground">From</p>
              <p className="mt-0.5 truncate text-sm font-medium text-foreground">{business.name}</p>
              <Link href="/app/settings/business" className="mt-1 inline-block text-xs text-primary hover:underline">Edit business details</Link>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 @lg:gap-x-4">
              <Field label={isInvoice ? "Invoice number" : "Quotation number"}>
                <Affix lead={<Hash />} muted><Input className={AFFIX_INPUT} readOnly disabled value={formValues.documentNumber || "Assigned when saved"} /></Affix>
              </Field>
              <Field label="Currency" error={errors.currency?.message}>
                <Select {...form.register("currency")}>{Array.from(new Set<string>([...CURRENCIES, business.currency, currency].filter(Boolean))).map((code) => <option key={code} value={code}>{code} ({currencySymbol(code)})</option>)}</Select>
              </Field>
              <Field label="Issue date" error={errors.issueDate?.message}><Input type="date" {...form.register("issueDate")} /></Field>
              <Field label={isInvoice ? "Due date" : "Valid until"} error={errors.dueDate?.message}><Input type="date" {...form.register("dueDate")} /></Field>
              <div className="col-span-2 flex flex-wrap items-center gap-1.5" role="group" aria-label={isInvoice ? "Payment terms" : "Validity"}>
                <span className="mr-1 text-xs text-muted-foreground">{isInvoice ? "Payment terms" : "Valid for"}</span>
                {terms.map((days) => (
                  <button
                    key={days}
                    type="button"
                    disabled={!issueDate}
                    onClick={() => setTerm(days)}
                    aria-pressed={termDays === days}
                    className={cn(
                      "h-7 pointer-coarse:h-9 rounded-full border px-2.5 text-xs font-medium transition-colors disabled:opacity-50",
                      termDays === days ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {days === 0 ? "On receipt" : `${days} days`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bill to */}
          <SheetSection title="Bill to">
            <div className="grid gap-4 @xl:grid-cols-2">
              <Field label="Client name" error={errors.clientName?.message}>
                <Affix lead={<Building2 />} invalid={Boolean(errors.clientName)}><Input className={AFFIX_INPUT} placeholder="Acme Corporation" aria-invalid={Boolean(errors.clientName)} {...form.register("clientName")} /></Affix>
              </Field>
              <Field label="Email" error={errors.clientEmail?.message}>
                <Affix lead={<Mail />} invalid={Boolean(errors.clientEmail)}><Input className={AFFIX_INPUT} type="email" placeholder="billing@acme.com" aria-invalid={Boolean(errors.clientEmail)} {...form.register("clientEmail")} /></Affix>
              </Field>
              {isInvoice ? (
                <div className="grid gap-1.5 @xl:col-span-2">
                  <span className="text-[13px] font-medium">Phone number</span>
                  <Affix lead={<Phone />} invalid={Boolean(errors.contactPhoneNumber)} className="@xl:max-w-[calc(50%-0.5rem)]">
                    <select aria-label="Country code" className="h-full max-w-[120px] shrink-0 cursor-pointer border-r border-input bg-transparent pr-2 text-sm text-foreground focus:outline-none" {...form.register("contactCountryCode")}>
                      {countryCallingCodes.map((item) => <option key={`${item.country}-${item.code}`} value={item.code}>{item.country} ({item.code})</option>)}
                    </select>
                    <Input className={cn(AFFIX_INPUT, "pl-3")} type="tel" inputMode="tel" placeholder="300 1234567" aria-label="Phone number" aria-invalid={Boolean(errors.contactPhoneNumber)} {...form.register("contactPhoneNumber")} />
                  </Affix>
                  {errors.contactPhoneNumber?.message ? <p role="alert" className="text-xs font-medium text-error">{errors.contactPhoneNumber.message}</p> : null}
                </div>
              ) : null}
            </div>
          </SheetSection>

          {/* Line items */}
          <section className="border-t border-border">
            <div className="flex items-baseline justify-between px-6 pb-3 pt-6">
              <h2 className="text-sm font-semibold text-foreground">Items</h2>
              <span className="text-xs text-muted-foreground">{fields.length} {fields.length === 1 ? "line" : "lines"}</span>
            </div>
            <div className={cn("hidden border-y border-border bg-muted/40 px-6 py-2 text-xs font-medium text-muted-foreground @2xl:grid", LINE_GRID)}>
              <span>#</span><span>Description</span><span>Qty</span><span>Price</span><span>Tax</span><span className="text-right">Amount</span><span />
            </div>
            <ol className="divide-y divide-border border-b border-border @2xl:border-t-0">
              {fields.map((field, index) => {
                const line = watchedItems[index];
                const itemErrors = errors.items?.[index];
                const amount = (line?.quantity ?? 0) * (line?.unitPrice ?? 0);
                return (
                  <li key={field.id} className={cn("grid gap-3 px-6 py-4 @2xl:items-start @2xl:py-2.5", LINE_GRID)}>
                    <span className="tabular hidden pt-2.5 text-xs text-muted-foreground @2xl:block">{index + 1}</span>
                    <LineField label={`Item ${index + 1}`} error={itemErrors?.description?.message}>
                      <Input placeholder="Describe the service or product" aria-label={`Item ${index + 1} description`} aria-invalid={Boolean(itemErrors?.description)} {...form.register(`items.${index}.description`)} />
                    </LineField>
                    <div className="grid grid-cols-3 gap-3 @2xl:contents">
                      <LineField label="Qty" error={itemErrors?.quantity?.message}>
                        <Input className="tabular" type="number" min="0" step="0.01" aria-label={`Item ${index + 1} quantity`} aria-invalid={Boolean(itemErrors?.quantity)} {...form.register(`items.${index}.quantity`, { valueAsNumber: true })} />
                      </LineField>
                      <LineField label="Price" error={itemErrors?.unitPrice?.message}>
                        <Affix lead={<span className="text-sm">{symbol}</span>} invalid={Boolean(itemErrors?.unitPrice)}>
                          <Input className={cn(AFFIX_INPUT, "tabular")} type="number" min="0" step="0.01" aria-label={`Item ${index + 1} unit price`} aria-invalid={Boolean(itemErrors?.unitPrice)} {...form.register(`items.${index}.unitPrice`, { valueAsNumber: true })} />
                        </Affix>
                      </LineField>
                      <LineField label="Tax" error={itemErrors?.taxRate?.message}>
                        <Affix trail={<span className="text-sm">%</span>} invalid={Boolean(itemErrors?.taxRate)}>
                          <Input className={cn(AFFIX_INPUT, "tabular pl-3")} type="number" min="0" max="100" step="0.01" aria-label={`Item ${index + 1} tax rate`} aria-invalid={Boolean(itemErrors?.taxRate)} {...form.register(`items.${index}.taxRate`, { valueAsNumber: true })} />
                        </Affix>
                      </LineField>
                    </div>
                    <div className="flex items-center justify-between gap-2 @2xl:contents">
                      <p className="tabular text-sm font-medium text-foreground @2xl:flex @2xl:h-10 @2xl:items-center @2xl:justify-end">
                        <span className="mr-2 font-normal text-muted-foreground @2xl:hidden">Amount</span>{formatCurrency(amount, currency)}
                      </p>
                      <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:bg-error/10 hover:text-error @2xl:mt-0.5" disabled={fields.length === 1} onClick={() => remove(index)} aria-label={`Remove item ${index + 1}`}><Trash2 /></Button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <button type="button" onClick={addItem} className="flex w-full items-center gap-2 px-6 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/[0.04]">
              <span className="grid size-5 place-items-center rounded-full border border-dashed border-primary/50"><Plus className="size-3" /></span>
              Add line item
            </button>

            <div className="flex justify-end border-t border-border px-6 py-5">
              <dl className="tabular grid w-full max-w-xs gap-2 text-sm">
                <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd>{formatCurrency(totals.subtotal, currency)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Tax</dt><dd>{formatCurrency(totals.taxAmount, currency)}</dd></div>
                <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3 text-foreground"><dt className="font-medium">Total</dt><dd className="text-lg font-semibold">{formatCurrency(totals.grandTotal, currency)}</dd></div>
              </dl>
            </div>
          </section>

          {isInvoice ? (
            <SheetSection title="Notes and payment terms" description="Printed at the bottom of the invoice.">
              <Textarea aria-label="Notes and payment terms" {...form.register("notes")} placeholder="e.g. Payment due within 14 days. Bank transfer to account 0000 0000 0000." className="min-h-24" />
            </SheetSection>
          ) : null}
        </div>

        <aside className="min-w-0 xl:sticky xl:top-20" aria-label="Summary">
          <div className="overflow-hidden rounded-xl bg-sidebar text-sidebar-foreground dark:ring-1 dark:ring-white/10">
            <div className="px-6 pb-5 pt-6">
              <p className="text-sm text-sidebar-muted">{isInvoice ? "Total due" : "Quoted total"}</p>
              <p className="tabular mt-2 break-words text-[34px] font-semibold leading-none tracking-tight text-white">{formatCurrency(totals.grandTotal, currency)}</p>
              <p className="mt-3 text-sm text-sidebar-muted">{dueLabel(isInvoice, dueDate, termDays)}</p>
            </div>
            <dl className="tabular grid gap-2.5 border-t border-white/10 px-6 py-5 text-sm">
              <SummaryRow label="Client" value={formValues.clientName || "Not added yet"} faint={!formValues.clientName} />
              <SummaryRow label="Items" value={filledItems ? `${filledItems} of ${fields.length} described` : "None described yet"} faint={!filledItems} />
              <SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal, currency)} />
              <SummaryRow label="Tax" value={formatCurrency(totals.taxAmount, currency)} />
            </dl>
            <div className="hidden border-t border-white/10 p-4 xl:block">
              <Button type="submit" isLoading={form.formState.isSubmitting} className="h-10 w-full bg-[#2ed3bf] text-[#0c2f2c] hover:bg-[#5fe3d2]">{id ? "Save changes" : `Create ${noun}`}</Button>
              <p className="mt-2.5 text-center text-xs text-sidebar-muted">{isInvoice && !id ? "Saved as a draft. You can review it before sending." : "You can come back and change it later."}</p>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */

const CURRENCIES = ["USD", "EUR", "GBP"] as const;

/** # | description | qty | price | tax | amount | remove — used by header and rows. */
const LINE_GRID = "@2xl:grid-cols-[16px_minmax(0,1fr)_64px_108px_76px_88px_32px] @2xl:gap-x-2.5 @4xl:grid-cols-[20px_minmax(0,1fr)_76px_128px_88px_112px_36px] @4xl:gap-x-3";

/** Strips an Input's own chrome so it can sit inside an Affix group. */
const AFFIX_INPUT = "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 shadow-none hover:border-0 focus:border-0 focus:ring-0 disabled:bg-transparent";

function currencySymbol(code: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((part) => part.type === "currency")?.value ?? code;
  } catch {
    return code;
  }
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysBetween(from: string, to: string) {
  const start = new Date(`${from}T00:00:00`).getTime();
  const end = new Date(`${to}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.round((end - start) / 86_400_000);
}

function dueLabel(isInvoice: boolean, dueDate: string, termDays: number | null) {
  if (!dueDate) return isInvoice ? "Add a due date" : "Add a validity date";
  const when = formatDate(dueDate);
  if (!isInvoice) return `Valid until ${when}`;
  if (termDays === 0) return `Due on receipt, ${when}`;
  if (termDays !== null && termDays > 0) return `Due ${when}, ${termDays} days after issue`;
  return `Due ${when}`;
}

/** An input group: optional leading/trailing adornment around a chrome-less control. */
function Affix({ lead, trail, invalid, muted, className, children }: { lead?: React.ReactNode; trail?: React.ReactNode; invalid?: boolean; muted?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex h-10 w-full min-w-0 items-center rounded-lg border bg-card shadow-[0_1px_1px_rgb(15_23_42/0.03)] transition-colors focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15 [&_svg]:size-4 [&_svg]:shrink-0",
        invalid ? "border-error" : "border-input hover:border-muted-foreground/40",
        muted && "bg-muted",
        className,
      )}
    >
      {lead ? <span className="grid h-full shrink-0 place-items-center pl-3 pr-2 text-muted-foreground">{lead}</span> : null}
      {children}
      {trail ? <span className="grid h-full shrink-0 place-items-center pl-1 pr-3 text-muted-foreground">{trail}</span> : null}
    </div>
  );
}

function SheetSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border px-6 py-6">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function SummaryRow({ label, value, faint }: { label: string; value: string; faint?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-sidebar-muted">{label}</dt>
      <dd className={cn("min-w-0 truncate text-right", faint ? "text-sidebar-muted" : "text-white")}>{value}</dd>
    </div>
  );
}

/** Line-item field: visible label on narrow sheets, column header on wide ones. */
function LineField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-xs font-medium text-muted-foreground @2xl:hidden">{label}</span>
      {children}
      {error ? <p role="alert" className="text-xs font-medium text-error">{error}</p> : null}
    </div>
  );
}
