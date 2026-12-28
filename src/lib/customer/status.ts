import type { InvoiceStatus, QuotationStatus } from "@/src/types/customer";

export const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  DRAFT: "Draft",
  UNPAID: "Unpaid",
  PAYMENT_PROCESSING: "Processing",
  PAID: "Paid",
  DELETED: "Deleted",
};

export const quotationStatusLabels: Record<QuotationStatus, string> = {
  PENDING: "Pending",
  EXPIRED: "Expired",
  CONVERTED: "Converted",
};

export function canEditInvoice(status: InvoiceStatus) {
  return status === "DRAFT" || status === "UNPAID";
}

export function canDeleteInvoice(status: InvoiceStatus) {
  return status === "DRAFT" || status === "UNPAID";
}

export function canEditQuotation(status: QuotationStatus) {
  return status !== "CONVERTED" && status !== "EXPIRED";
}

export type StatusTone = "success" | "warning" | "error" | "neutral" | "primary";

export function invoiceStatusTone(status: InvoiceStatus): StatusTone {
  if (status === "PAID") return "success";
  if (status === "UNPAID") return "warning";
  if (status === "PAYMENT_PROCESSING") return "primary";
  if (status === "DELETED") return "error";
  return "neutral";
}

export function quotationStatusTone(status: QuotationStatus): StatusTone {
  if (status === "CONVERTED") return "success";
  if (status === "EXPIRED") return "error";
  return "warning";
}
