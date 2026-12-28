import axios from "axios";
import { getStoredUserInfo } from "@/lib/auth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { quotationService } from "@/src/services/customer/quotation.service";
import { normalizeInvoice, normalizeQuotation } from "@/src/lib/customer/normalize";
import type { QuotationPagination, QuotationRequest } from "@/src/types/customer";

export function useQuotations({ page = 0, size = 20 }: QuotationPagination = {}, enabled = true) {
  const user = getStoredUserInfo();
  return useQuery({
    queryKey: ["customer", "quotations", "list", user?.userId, user?.workspaceId, page, size],
    queryFn: () => quotationService.list({ page, size }),
    enabled,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) return false;
      return failureCount < 1;
    },
  });
}

export function useQuotation(id: string, enabled = true) {
  const user = getStoredUserInfo();
  return useQuery({
    queryKey: ["customer", "quotations", "detail", user?.userId, user?.workspaceId, id],
    queryFn: async () => normalizeQuotation(await quotationService.detail(id)),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: QuotationRequest) => quotationService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["customer", "quotations"] });
    },
  });
}

export function useConvertQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => normalizeInvoice(await quotationService.convertToInvoice(id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["customer", "quotations"] });
      void queryClient.invalidateQueries({ queryKey: ["customer", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["customer", "dashboard"] });
    },
  });
}
