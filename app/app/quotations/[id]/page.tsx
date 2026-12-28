import { DocumentDetail } from "@/components/invoice/document-detail";

export default async function QuotationDetailPage(props: PageProps<"/app/quotations/[id]">) {
  const { id } = await props.params;
  return <DocumentDetail id={id} type="quotation" />;
}
