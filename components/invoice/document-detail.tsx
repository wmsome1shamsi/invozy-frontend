"use client";

import { ArrowLeft, ArrowRightLeft, CheckCircle2, Copy, Download, ExternalLink, Link2, Mail, MessageCircle, Pencil, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/common/toast";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCustomerApiErrorMessage, getPaymentLinkErrorMessage } from "@/src/lib/customer/api";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { normalizeLocalPaymentLinkUrl } from "@/src/lib/customer/payment-links";
import { calculateDocumentTotals } from "@/src/lib/customer/totals";
import { canDeleteInvoice, canEditInvoice, invoiceStatusLabels, invoiceStatusTone, quotationStatusLabels, quotationStatusTone } from "@/src/lib/customer/status";
import { hasPermission } from "@/src/lib/customer/permissions";
import { useDeleteInvoice, useInvoice, useInvoicePaymentLink, useMarkInvoicePaid, usePublishInvoice } from "@/src/hooks/customer/useInvoices";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { useConvertQuotation, useQuotation } from "@/src/hooks/customer/useQuotations";
import { useSettings } from "@/src/hooks/customer/useSettings";
import { pdfService } from "@/src/services/customer/pdf.service";
import type { InvoiceStatus, QuotationStatus } from "@/src/types/customer";

type PendingAction = "markPaid" | "delete" | "convert" | null;

export function DocumentDetail({ id, type }: { id: string; type: "invoice" | "quotation" }) {
  const router = useRouter();
  const invoice = useInvoice(id, type === "invoice");
  const quotation = useQuotation(id, type === "quotation");
  const settings = useSettings();
  const [generatedPaymentLink, setGeneratedPaymentLink] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [downloading, setDownloading] = useState(false);
  const deleteInvoice = useDeleteInvoice();
  const markPaid = useMarkInvoicePaid();
  const publishInvoice = usePublishInvoice();
  const paymentLink = useInvoicePaymentLink();
  const convertQuotation = useConvertQuotation();
  const permissions = useWorkspacePermissions();
  const canManageInvoices = hasPermission(permissions.data, "invoices.manage");
  const canManageQuotations = hasPermission(permissions.data, "quotations.manage");
  const toast = useToast();
  const isInvoice = type === "invoice";
  const query = isInvoice ? invoice : quotation;
  const doc = query.data;
  const businessName = settings.data?.businessName || "Your business";
  const listHref = isInvoice ? "/app/invoices" : "/app/quotations";

  if (query.isLoading) return <PageSkeleton />;
  if (query.isError) return <ErrorState description={getCustomerApiErrorMessage(query.error)} onRetry={() => void query.refetch()} />;
  if (!doc) {
    return <EmptyState title={`This ${type} doesn't exist`} description="It may have been deleted, or the link is wrong." action={<Button asChild href={listHref} variant="secondary">Back to {isInvoice ? "invoices" : "quotations"}</Button>} />;
  }

  const totals = calculateDocumentTotals(doc.items);
  const status = doc.status;
  const editable = isInvoice && canManageInvoices && canEditInvoice(status as InvoiceStatus);
  const deletable = isInvoice && canManageInvoices && canDeleteInvoice(status as InvoiceStatus);
  const statusLabel = isInvoice ? invoiceStatusLabels[status as InvoiceStatus] : quotationStatusLabels[status as QuotationStatus];
  const statusTone = isInvoice ? invoiceStatusTone(status as InvoiceStatus) : quotationStatusTone(status as QuotationStatus);
  const invoicePaymentLink = isInvoice ? generatedPaymentLink ?? doc.activePaymentLink ?? null : null;
  const usableInvoicePaymentLink = invoicePaymentLink ? normalizeLocalPaymentLinkUrl(invoicePaymentLink) : null;
  const secondDate = isInvoice ? ("dueDate" in doc ? doc.dueDate : doc.issueDate) : ("validUntil" in doc ? doc.validUntil : doc.issueDate);
  const canConvert = !isInvoice && canManageQuotations && canManageInvoices && status !== "CONVERTED";
  const showPaymentPanel = isInvoice && canManageInvoices && status !== "PAID" && (status === "UNPAID" || Boolean(usableInvoicePaymentLink));

  const copyPaymentLink = async (url: string) => {
    await navigator.clipboard.writeText(normalizeLocalPaymentLinkUrl(url));
    toast("Payment link copied.", "success");
  };
  const openPaymentLink = (url: string) => window.open(normalizeLocalPaymentLinkUrl(url), "_blank", "noopener,noreferrer");
  const sharePaymentLinkOnWhatsApp = (url: string) => {
    const message = `Hi, please pay your invoice using this secure payment link: ${normalizeLocalPaymentLinkUrl(url)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };
  const sharePaymentLinkByEmail = (url: string) => {
    const body = `Hi,\n\nPlease pay your invoice using this secure payment link:\n${normalizeLocalPaymentLinkUrl(url)}`;
    window.location.href = `mailto:${doc.client.email ?? ""}?subject=${encodeURIComponent(`Invoice ${doc.number}`)}&body=${encodeURIComponent(body)}`;
  };
  const sendPaymentLink = () => {
    paymentLink.mutate(doc.id, {
      onSuccess: ({ url }) => {
        setGeneratedPaymentLink(url);
        void copyPaymentLink(url).catch(() => toast("Payment link created. Use Copy to copy it.", "warning"));
        void invoice.refetch();
      },
      onError: (error) => toast(getPaymentLinkErrorMessage(error), "error"),
    });
  };
  const download = async () => {
    setDownloading(true);
    try {
      await (isInvoice ? pdfService.downloadInvoice(doc.id) : pdfService.downloadQuotation(doc.id));
    } catch (error) {
      toast(getCustomerApiErrorMessage(error), "error");
    } finally {
      setDownloading(false);
    }
  };
  const publish = () => publishInvoice.mutate(doc.id, {
    onSuccess: () => { toast(`${doc.number} published.`, "success"); void invoice.refetch(); },
    onError: (error) => toast(getCustomerApiErrorMessage(error), "error"),
  });
  const confirmPending = () => {
    if (pending === "markPaid") {
      markPaid.mutate(doc.id, {
        onSuccess: () => { toast(`${doc.number} marked as paid.`, "success"); setPending(null); void invoice.refetch(); },
        onError: (error) => toast(getCustomerApiErrorMessage(error), "error"),
      });
    }
    if (pending === "delete") {
      deleteInvoice.mutate(doc.id, {
        onSuccess: () => { toast(`${doc.number} deleted.`, "success"); router.push("/app/invoices"); },
        onError: (error) => toast(getCustomerApiErrorMessage(error), "error"),
      });
    }
    if (pending === "convert") {
      convertQuotation.mutate(doc.id, {
        onSuccess: (created) => { toast(`Converted to invoice ${created.number}.`, "success"); router.push(`/app/invoices/${created.id}`); },
        onError: (error) => { toast(getCustomerApiErrorMessage(error), "error"); setPending(null); },
      });
    }
  };

  const primaryAction = isInvoice && canManageInvoices
    ? status === "DRAFT"
      ? <Button onClick={publish} isLoading={publishInvoice.isPending}><Send />Publish invoice</Button>
      : status === "UNPAID" || status === "PAYMENT_PROCESSING"
        ? <Button onClick={() => setPending("markPaid")}><CheckCircle2 />Mark as paid</Button>
        : null
    : canConvert
      ? <Button onClick={() => setPending("convert")}><ArrowRightLeft />Convert to invoice</Button>
      : null;

  const dialog = {
    markPaid: { title: `Mark ${doc.number} as paid?`, description: `Record ${formatCurrency(totals.grandTotal, doc.currency)} from ${doc.client.name} as received. Use this for payments made outside a payment link.`, confirmLabel: "Mark as paid", destructive: false, loading: markPaid.isPending },
    delete: { title: `Delete ${doc.number}?`, description: "The invoice will be removed from your workspace. This can't be undone.", confirmLabel: "Delete invoice", destructive: true, loading: deleteInvoice.isPending },
    convert: { title: `Convert ${doc.number} to an invoice?`, description: `A new invoice for ${doc.client.name} will be created from this quotation, and the quotation will be marked as converted.`, confirmLabel: "Convert to invoice", destructive: false, loading: convertQuotation.isPending },
  };
  const activeDialog = pending ? dialog[pending] : null;

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <Link href={listHref} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-3.5" />{isInvoice ? "Invoices" : "Quotations"}
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{doc.number}</h1>
              <StatusBadge value={statusLabel ?? status} tone={statusTone} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {doc.client.name} · <span className="tabular font-medium text-foreground">{formatCurrency(totals.grandTotal, doc.currency)}</span> · {isInvoice ? "Due" : "Valid until"} {formatDate(secondDate)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {deletable ? <Button variant="ghost" size="icon" className="hover:bg-error/10 hover:text-error" title="Delete invoice" aria-label="Delete invoice" onClick={() => setPending("delete")}><Trash2 /></Button> : null}
            <Button variant="secondary" onClick={() => void download()} isLoading={downloading}>{downloading ? null : <Download />}PDF</Button>
            {editable ? <Button asChild href={`/app/invoices/${doc.id}/edit`} variant="secondary"><Pencil />Edit</Button> : null}
            {primaryAction}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-pop" aria-label={`${isInvoice ? "Invoice" : "Quotation"} ${doc.number}`}>
          <div className="h-1.5 bg-primary" />
          <div className="p-6 sm:p-10">
            <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-semibold">{businessName}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-3xl font-semibold tracking-tight text-primary">{isInvoice ? "Invoice" : "Quotation"}</p>
                <p className="tabular mt-1 text-sm text-muted-foreground">{doc.number}</p>
              </div>
            </header>

            <div className="mt-10 grid gap-6 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Bill to</p>
                <p className="mt-1.5 font-semibold">{doc.client.name}</p>
                <p className="text-sm leading-6 text-muted-foreground">
                  {doc.client.email}
                  {doc.client.phone ? <><br />{doc.client.phone}</> : null}
                  {doc.client.address ? <><br />{doc.client.address}</> : null}
                </p>
              </div>
              <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1.5 text-sm sm:text-right">
                <dt className="text-muted-foreground">Issued</dt><dd className="tabular font-medium">{formatDate(doc.issueDate)}</dd>
                <dt className="text-muted-foreground">{isInvoice ? "Due" : "Valid until"}</dt><dd className="tabular font-medium">{formatDate(secondDate)}</dd>
              </dl>
            </div>

            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b-2 border-foreground/80 text-xs text-muted-foreground">
                  <tr><th className="pb-2.5 pr-3 font-medium">Description</th><th className="px-3 pb-2.5 text-right font-medium">Qty</th><th className="px-3 pb-2.5 text-right font-medium">Unit price</th><th className="px-3 pb-2.5 text-right font-medium">Tax</th><th className="pb-2.5 pl-3 text-right font-medium">Amount</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {doc.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3.5 pr-3">{item.description}</td>
                      <td className="px-3 py-3.5 text-right text-muted-foreground">{item.quantity}</td>
                      <td className="px-3 py-3.5 text-right text-muted-foreground">{formatCurrency(item.unitPrice, doc.currency)}</td>
                      <td className="px-3 py-3.5 text-right text-muted-foreground">{item.taxRate}%</td>
                      <td className="py-3.5 pl-3 text-right font-medium">{formatCurrency(item.quantity * item.unitPrice, doc.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="tabular ml-auto mt-6 grid max-w-xs gap-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd>{formatCurrency(totals.subtotal, doc.currency)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Tax</dt><dd>{formatCurrency(totals.taxAmount, doc.currency)}</dd></div>
              <div className="mt-2 flex items-baseline justify-between rounded-lg bg-primary/[0.07] px-3 py-2.5"><dt className="font-medium">Total due</dt><dd className="text-xl font-semibold">{formatCurrency(totals.grandTotal, doc.currency)}</dd></div>
            </dl>

            {doc.notes ? (
              <div className="mt-10 border-t border-border pt-6">
                <p className="text-xs font-medium text-muted-foreground">Notes</p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-6">{doc.notes}</p>
              </div>
            ) : null}
          </div>
        </article>

        <aside className="grid gap-4 xl:sticky xl:top-20">
          {showPaymentPanel ? (
            <Card className="p-0">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-[15px] font-semibold">Get paid online</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{usableInvoicePaymentLink ? "Send this secure link to your client." : "Create a secure link your client can pay with."}</p>
              </div>
              <div className="grid gap-2 p-5">
                {usableInvoicePaymentLink ? (
                  <>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 py-1 pl-3 pr-1">
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{usableInvoicePaymentLink}</span>
                      <Button variant="ghost" size="icon" className="size-8" title="Copy link" aria-label="Copy payment link" onClick={() => void copyPaymentLink(usableInvoicePaymentLink).catch(() => toast("Couldn't copy the payment link.", "error"))}><Copy /></Button>
                      <Button variant="ghost" size="icon" className="size-8" title="Open link" aria-label="Open payment link" onClick={() => openPaymentLink(usableInvoicePaymentLink)}><ExternalLink /></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="secondary" size="sm" onClick={() => sharePaymentLinkByEmail(usableInvoicePaymentLink)}><Mail />Email</Button>
                      <Button variant="secondary" size="sm" onClick={() => sharePaymentLinkOnWhatsApp(usableInvoicePaymentLink)}><MessageCircle />WhatsApp</Button>
                    </div>
                  </>
                ) : (
                  <Button onClick={sendPaymentLink} isLoading={paymentLink.isPending} className="w-full"><Link2 />Create payment link</Button>
                )}
              </div>
            </Card>
          ) : null}

          <Card className="p-0">
            <div className="border-b border-border px-5 py-4"><h2 className="text-[15px] font-semibold">Summary</h2></div>
            <dl className="grid gap-3 p-5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Status</dt><dd><StatusBadge value={statusLabel ?? status} tone={statusTone} /></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Client</dt><dd className="truncate font-medium">{doc.client.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Line items</dt><dd className="tabular font-medium">{doc.items.length}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Total</dt><dd className="tabular font-semibold">{formatCurrency(totals.grandTotal, doc.currency)}</dd></div>
              {isInvoice && doc.createdVia === "AI" ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Created with</dt><dd className="font-medium">AI draft</dd></div> : null}
            </dl>
            {isInvoice && canManageInvoices && !editable && status !== "DELETED" ? (
              <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">{status === "PAID" ? "Paid invoices can't be edited." : "This invoice can't be edited while payment is processing."}</p>
            ) : null}
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(activeDialog)}
        title={activeDialog?.title ?? ""}
        description={activeDialog?.description ?? ""}
        confirmLabel={activeDialog?.confirmLabel ?? "Confirm"}
        destructive={activeDialog?.destructive}
        loading={activeDialog?.loading}
        onCancel={() => setPending(null)}
        onConfirm={confirmPending}
      />
    </div>
  );
}
