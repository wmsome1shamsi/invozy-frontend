import { DocumentForm } from "@/components/invoice/document-form";

export default async function EditInvoicePage(props: PageProps<"/app/invoices/[id]/edit">) {
  const { id } = await props.params;
  return <DocumentForm type="invoice" id={id} />;
}
