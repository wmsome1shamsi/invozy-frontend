import { DocumentForm } from "@/components/invoice/document-form";

export default async function NewInvoicePage(props: PageProps<"/app/invoices/new">) {
  const { mode } = await props.searchParams;
  return <DocumentForm type="invoice" startWithAi={mode === "ai"} />;
}
