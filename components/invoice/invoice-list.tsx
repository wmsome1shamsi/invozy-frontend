"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Copy, Download, FilePlus2, Link2, Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useToast } from "@/components/common/toast";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPaymentLinkErrorMessage } from "@/src/lib/customer/api";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { normalizeLocalPaymentLinkUrl } from "@/src/lib/customer/payment-links";
import { canDeleteInvoice, canEditInvoice, invoiceStatusLabels, invoiceStatusTone } from "@/src/lib/customer/status";
import { hasPermission } from "@/src/lib/customer/permissions";
import { useDeleteInvoice, useInvoicePaymentLink, useInvoices } from "@/src/hooks/customer/useInvoices";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { pdfService } from "@/src/services/customer/pdf.service";
import type { Invoice, InvoiceStatus } from "@/src/types/customer";

const statusTabs: Array<{ value: InvoiceStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PAYMENT_PROCESSING", label: "Processing" },
  { value: "PAID", label: "Paid" },
];

const PAGE_SIZE = 20;

function isOverdue(invoice: Invoice) {
  if (invoice.status !== "UNPAID") return false;
  const due = new Date(invoice.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !Number.isNaN(due.getTime()) && due < today;
}

export function InvoiceList() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Invoice | null>(null);
  const [generatedPaymentLinks, setGeneratedPaymentLinks] = useState<Record<string, string>>({});
  const invoices = useInvoices({ status, clientName: search || undefined, page, size: PAGE_SIZE });
  const deleteInvoice = useDeleteInvoice();
  const paymentLink = useInvoicePaymentLink();
  const permissions = useWorkspacePermissions();
  const canManageInvoices = hasPermission(permissions.data, "invoices.manage");
  const toast = useToast();
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (invoices.data?.items ?? []).filter((invoice) => {
      const matchesQuery = !query || invoice.number.toLowerCase().includes(query) || invoice.client.name.toLowerCase().includes(query);
      return matchesQuery && (status === "ALL" || invoice.status === status);
    });
  }, [invoices.data?.items, search, status]);
  const totalElements = invoices.data?.totalElements ?? filtered.length;
  const totalPages = Math.max(1, invoices.data?.totalPages ?? 1);

  const copyPaymentLink = async (url: string) => {
    await navigator.clipboard.writeText(normalizeLocalPaymentLinkUrl(url));
    toast("Payment link copied.", "success");
  };

  const sendPaymentLink = (invoice: Invoice) => {
    paymentLink.mutate(invoice.id, {
      onSuccess: ({ url }) => {
        setGeneratedPaymentLinks((current) => ({ ...current, [invoice.id]: url }));
        void copyPaymentLink(url).catch(() => toast("Payment link created. Use Copy link to copy it.", "warning"));
      },
      onError: (error) => toast(getPaymentLinkErrorMessage(error), "error"),
    });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteInvoice.mutate(pendingDelete.id, {
      onSuccess: () => { toast(`${pendingDelete.number} deleted.`, "success"); setPendingDelete(null); },
      onError: () => toast("Couldn't delete the invoice. Try again.", "error"),
    });
  };

  const isGeneratingPaymentLink = (invoiceId: string) => paymentLink.isPending && paymentLink.variables === invoiceId;

  const paymentLinkAction = (invoice: Invoice, full = false) => {
    const invoicePaymentLink = generatedPaymentLinks[invoice.id] ?? invoice.activePaymentLink ?? null;
    const usable = invoicePaymentLink ? normalizeLocalPaymentLinkUrl(invoicePaymentLink) : null;
    if (!canManageInvoices) return null;
    if (invoice.status === "UNPAID" && !invoicePaymentLink) {
      return <Button variant={full ? "secondary" : "ghost"} size="sm" className={full ? "w-full" : undefined} title="Create a payment link and copy it" isLoading={isGeneratingPaymentLink(invoice.id)} onClick={() => sendPaymentLink(invoice)}><Link2 />Payment link</Button>;
    }
    if (invoice.status !== "PAID" && usable) {
      return <Button variant={full ? "secondary" : "ghost"} size="sm" className={full ? "w-full" : undefined} title="Copy payment link" onClick={() => void copyPaymentLink(usable).catch(() => toast("Couldn't copy the payment link.", "error"))}><Copy />Copy link</Button>;
    }
    return null;
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Invoices"
        description="Create, send and track payment on every invoice."
        actions={canManageInvoices ? <Button asChild href="/app/invoices/new"><FilePlus2 />New invoice</Button> : null}
      />

      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by status">
            {statusTabs.map((tab) => {
              const active = status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setStatus(tab.value); setPage(0); }}
                  className={cn("inline-flex h-8 pointer-coarse:h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", active && "bg-muted text-foreground")}
                >
                  {tab.label}
                  {active && !invoices.isLoading ? <span className="tabular rounded bg-card px-1.5 text-xs text-foreground ring-1 ring-border">{totalElements}</span> : null}
                </button>
              );
            })}
          </div>
          <div className="w-full lg:w-72">
            <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(0); }} placeholder="Search by number or client" />
          </div>
        </div>

        {invoices.isLoading ? (
          <div className="grid gap-px" aria-busy="true">
            {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-14 animate-pulse bg-muted/50" />)}
          </div>
        ) : invoices.isError ? (
          <div className="p-4"><ErrorState title="Couldn't load invoices" onRetry={() => invoices.refetch()} /></div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={search || status !== "ALL" ? "No matching invoices" : "No invoices yet"}
              description={search || status !== "ALL" ? "Try a different search or status filter." : "Create your first invoice to start getting paid."}
              action={canManageInvoices && !search && status === "ALL" ? <Button asChild href="/app/invoices/new"><FilePlus2 />New invoice</Button> : null}
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Client</th>
                    <th className="px-3 py-2.5 font-medium">Issued</th>
                    <th className="px-3 py-2.5 font-medium">Due</th>
                    <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((invoice) => {
                    const overdue = isOverdue(invoice);
                    return (
                      <tr key={invoice.id} className="row-accent group hover:bg-muted/40">
                        <td className="px-5 py-3">
                          <Link href={`/app/invoices/${invoice.id}`} className="block min-w-0 focus-visible:outline-none">
                            <span className="block font-medium text-foreground group-hover:text-primary">{invoice.client.name}</span>
                            <span className="block text-xs text-muted-foreground">{invoice.number}{invoice.createdVia === "AI" ? " · AI draft" : ""}</span>
                          </Link>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{formatDate(invoice.issueDate)}</td>
                        <td className={cn("px-3 py-3 text-muted-foreground", overdue && "font-medium text-error")}>{formatDate(invoice.dueDate)}{overdue ? <span className="ml-1.5 text-xs">Overdue</span> : null}</td>
                        <td className="px-3 py-3 text-right font-semibold">{formatCurrency(invoice.amount, invoice.currency)}</td>
                        <td className="px-3 py-3"><StatusBadge value={invoiceStatusLabels[invoice.status]} tone={invoiceStatusTone(invoice.status)} /></td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-0.5">
                            {paymentLinkAction(invoice)}
                            {canManageInvoices && canEditInvoice(invoice.status) ? <Button asChild href={`/app/invoices/${invoice.id}/edit`} variant="ghost" size="icon" title="Edit" aria-label={`Edit ${invoice.number}`}><Pencil /></Button> : null}
                            <Button variant="ghost" size="icon" title="Download PDF" aria-label={`Download ${invoice.number} PDF`} onClick={() => void pdfService.downloadInvoice(invoice.id)}><Download /></Button>
                            {canManageInvoices && canDeleteInvoice(invoice.status) ? <Button variant="ghost" size="icon" className="hover:bg-error/10 hover:text-error" title="Delete" aria-label={`Delete ${invoice.number}`} onClick={() => setPendingDelete(invoice)}><Trash2 /></Button> : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-border md:hidden">
              {filtered.map((invoice) => (
                <li key={invoice.id} className="p-4">
                  <Link href={`/app/invoices/${invoice.id}`} className="block">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{invoice.client.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{invoice.number} · Due {formatDate(invoice.dueDate)}</p>
                      </div>
                      <p className="tabular shrink-0 font-semibold">{formatCurrency(invoice.amount, invoice.currency)}</p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-3">
                      <StatusBadge value={invoiceStatusLabels[invoice.status]} tone={invoiceStatusTone(invoice.status)} />
                      {isOverdue(invoice) ? <span className="text-xs font-medium text-error">Overdue</span> : null}
                    </div>
                  </Link>
                  {paymentLinkAction(invoice, true) ? <div className="mt-3">{paymentLinkAction(invoice, true)}</div> : null}
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
              <span className="tabular">{totalElements} invoice{totalElements === 1 ? "" : "s"}{totalPages > 1 ? ` · Page ${page + 1} of ${totalPages}` : ""}</span>
              {totalPages > 1 ? (
                <div className="flex gap-1">
                  <Button variant="secondary" size="icon" className="size-8" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ChevronLeft /></Button>
                  <Button variant="secondary" size="icon" className="size-8" aria-label="Next page" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)}><ChevronRight /></Button>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.number ?? "invoice"}?`}
        description="The invoice will be removed from your workspace. This can't be undone."
        confirmLabel="Delete invoice"
        destructive
        loading={deleteInvoice.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
