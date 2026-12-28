import { FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

export default async function EditQuotationPage(props: PageProps<"/app/quotations/[id]/edit">) {
  const { id } = await props.params;
  return (
    <div className="grid gap-6">
      <PageHeader title="Edit quotation" />
      <EmptyState
        title="Quotations can't be edited"
        description="Once a quotation is created its details are fixed. Create a new quotation with the changes instead."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild href={`/app/quotations/${id}`} variant="secondary">Back to quotation</Button>
            <Button asChild href="/app/quotations/new"><FilePlus2 />New quotation</Button>
          </div>
        }
      />
    </div>
  );
}
