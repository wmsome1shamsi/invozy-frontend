import { DocumentDetail } from "@/components/invoice/document-detail";

export default async function InvoiceDetailPage(props: PageProps<"/app/invoices/[id]">) {
  const { id } = await props.params;
  return <DocumentDetail id={id} type="invoice" />;
}
