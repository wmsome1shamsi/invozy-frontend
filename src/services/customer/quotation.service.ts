import { customerApi } from "@/src/lib/customer/api";
import type { InvoiceResponse, PageResponse, QuotationPagination, QuotationRequest, QuotationResponse } from "@/src/types/customer";

export const quotationService = {
  async list({ page = 0, size = 20 }: QuotationPagination = {}) {
    const response = await customerApi.get<PageResponse<QuotationResponse>>("/quotations", {
      params: {
        page: Number.isFinite(page) ? Math.max(0, Math.trunc(page)) : 0,
        size: Number.isFinite(size) ? Math.min(100, Math.max(1, Math.trunc(size))) : 20,
      },
    });
    return response.data;
  },
  async detail(id: string) {
    const response = await customerApi.get<QuotationResponse>(`/quotations/${id}`);
    return response.data;
  },
  async create(payload: QuotationRequest) {
    const response = await customerApi.post<QuotationResponse>("/quotations", payload);
    return response.data;
  },
  async convertToInvoice(id: string) {
    const response = await customerApi.post<InvoiceResponse>(`/quotations/${id}/convert`);
    return response.data;
  },
};
