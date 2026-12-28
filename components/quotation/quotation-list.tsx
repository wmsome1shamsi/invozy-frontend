"use client";

import axios from "axios";
import Link from "next/link";
import { ArrowRightLeft, ChevronLeft, ChevronRight, Download, FilePlus2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/common/toast";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { Select } from "@/components/ui/form";
import { getCustomerApiErrorMessage } from "@/src/lib/customer/api";
import { formatCurrency, formatDate } from "@/src/lib/customer/formatters";
import { hasPermission } from "@/src/lib/customer/permissions";
import { quotationStatusLabels, quotationStatusTone } from "@/src/lib/customer/status";
import { useWorkspacePermissions } from "@/src/hooks/customer/usePermissions";
import { useConvertQuotation, useQuotations } from "@/src/hooks/customer/useQuotations";
import { pdfService } from "@/src/services/customer/pdf.service";
import type { QuotationResponse } from "@/src/types/customer";

function quotationError(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return "You do not have permission to access quotations or perform this action. Contact your workspace owner.";
  }
  return getCustomerApiErrorMessage(error);
}

function QuotationActions({ quotation, canConvert }: { quotation: QuotationResponse; canConvert: boolean }) {
  const toast = useToast();
  const conversion = useConvertQuotation();
  const [downloading, setDownloading] = useState(false);
  const id = String(quotation.id);
  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await pdfService.downloadQuotation(id);
    } catch (error) {
      toast(quotationError(error), "error");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-0.5">
      {canConvert && quotation.status !== "CONVERTED" ? (
        <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10 hover:text-primary" isLoading={conversion.isPending} onClick={() => conversion.mutate(id, {
          onSuccess: () => toast("Quotation converted to invoice.", "success"),
          onError: (error) => toast(quotationError(error), "error"),
        })}><ArrowRightLeft />Convert to invoice</Button>
      ) : null}
      <Button variant="ghost" size="icon" title="Download PDF" aria-label={"Download " + (quotation.quotationNumber ?? "quotation") + " PDF"} isLoading={downloading} onClick={() => void download()}>{downloading ? null : <Download />}</Button>
    </div>
  );
}

function QuotationStatus({ quotation }: { quotation: QuotationResponse }) {
  return <StatusBadge value={quotationStatusLabels[quotation.status] ?? quotation.status} tone={quotationStatusTone(quotation.status)} />;
}

export function QuotationList() {
  const [pagination, setPagination] = useState({ page: 0, size: 20 });
  const permissions = useWorkspacePermissions();
  const canView = hasPermission(permissions.data, "quotations.view");
  const canCreate = hasPermission(permissions.data, "quotations.manage");
  const canConvert = canCreate && hasPermission(permissions.data, "invoices.manage");
  const quotations = useQuotations(pagination, canView);
  const data = quotations.data;
  const createAction = canCreate ? <Button asChild href="/app/quotations/new"><FilePlus2 />New quotation</Button> : null;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Quotations"
        description="Send proposals to clients and turn accepted ones into invoices."
        actions={<>
          {canView ? <Button variant="secondary" size="icon" title="Refresh" aria-label="Refresh quotations" disabled={quotations.isFetching} onClick={() => void quotations.refetch()}><RefreshCw className={quotations.isFetching ? "animate-spin" : undefined} /></Button> : null}
          {createAction}
        </>}
      />
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      {permissions.isLoading || (canView && quotations.isLoading) ? (
        <div role="status" className="grid gap-px">
          <span className="sr-only">Loading quotations</span>
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-14 animate-pulse bg-muted/50" />)}
        </div>
      ) : permissions.isError ? (
        <div className="p-4"><ErrorState description={quotationError(permissions.error)} onRetry={() => void permissions.refetch()} /></div>
      ) : !canView ? (
        <div className="p-4"><ErrorState title="Quotation access required" description="You need permission to view quotations. Contact your workspace owner." /></div>
      ) : quotations.isError ? (
        <div className="p-4"><ErrorState title="Unable to load quotations" description={quotationError(quotations.error)} onRetry={() => void quotations.refetch()} /></div>
      ) : data ? (
        <>
          {!data.items.length ? (
            <div className="p-4"><EmptyState title={data.totalElements ? "No quotations on this page" : "No quotations yet"} description={data.totalElements ? "Return to a previous page to see your quotations." : "Create your first quotation to send a proposal to a client."} action={createAction} /></div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Client</th><th className="px-3 py-2.5 font-medium">Issued</th><th className="px-3 py-2.5 font-medium">Valid until</th><th className="px-3 py-2.5 text-right font-medium">Total</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((quotation) => (
                      <tr key={quotation.id} className="row-accent group hover:bg-muted/40">
                        <td className="px-5 py-3"><Link href={"/app/quotations/" + quotation.id} className="block"><span className="block font-medium group-hover:text-primary">{quotation.clientName}</span><span className="block text-xs text-muted-foreground">{quotation.quotationNumber} · {quotation.clientEmail}</span></Link></td>
                        <td className="px-3 py-3 text-muted-foreground">{formatDate(quotation.quotationDate)}</td>
                        <td className="px-3 py-3 text-muted-foreground">{formatDate(quotation.validUntil)}</td>
                        <td className="px-3 py-3 text-right font-semibold">{formatCurrency((quotation.totalCents ?? 0) / 100, quotation.currency)}</td>
                        <td className="px-3 py-3"><QuotationStatus quotation={quotation} /></td>
                        <td className="px-5 py-3"><QuotationActions quotation={quotation} canConvert={canConvert} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-border md:hidden">
                {data.items.map((quotation) => (
                  <div key={quotation.id} className="p-4">
                    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><Link href={"/app/quotations/" + quotation.id} className="block truncate font-medium hover:text-primary">{quotation.clientName}</Link><p className="mt-0.5 text-xs text-muted-foreground">{quotation.quotationNumber} · Valid until {formatDate(quotation.validUntil)}</p></div><p className="tabular shrink-0 font-semibold">{formatCurrency((quotation.totalCents ?? 0) / 100, quotation.currency)}</p></div>
                    <div className="mt-2.5 mb-1 flex items-center justify-between gap-2"><QuotationStatus quotation={quotation} /></div>
                    <QuotationActions quotation={quotation} canConvert={canConvert} />
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-2.5">
            <p className="tabular text-xs text-muted-foreground">Showing {data.items.length ? data.page * data.size + 1 : 0}–{data.items.length ? data.page * data.size + data.items.length : 0} of {data.totalElements}</p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">Rows
                <Select className="h-8 w-auto text-xs" aria-label="Rows per page" value={pagination.size} disabled={quotations.isFetching} onChange={(event) => setPagination({ page: 0, size: Number(event.target.value) })}>
                  {[20, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
                </Select>
              </label>
              <span className="tabular text-xs text-muted-foreground">Page {data.totalPages ? data.page + 1 : 0} of {data.totalPages}</span>
              <Button variant="secondary" size="icon" className="size-8" aria-label="Previous page" disabled={quotations.isFetching || data.page <= 0} onClick={() => setPagination((current) => ({ ...current, page: Math.max(0, data.page - 1) }))}><ChevronLeft /></Button>
              <Button variant="secondary" size="icon" className="size-8" aria-label="Next page" disabled={quotations.isFetching || data.page + 1 >= data.totalPages} onClick={() => setPagination((current) => ({ ...current, page: data.page + 1 }))}><ChevronRight /></Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
    </div>
  );
}
