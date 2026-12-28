import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <div className="grid size-12 place-items-center rounded-xl bg-warning/10 text-warning">
        <ShieldAlert className="size-6" />
      </div>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Your workspace role doesn&apos;t include this section. Ask the workspace owner to update your access.</p>
      <Button asChild href="/app" variant="secondary" className="mt-6">Go to workspace</Button>
    </div>
  );
}
