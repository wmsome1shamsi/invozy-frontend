import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Both artworks are rendered and CSS picks one, so server and client markup
 * always match. `surface="dark"` forces the light-on-dark artwork, for
 * surfaces that are dark in both themes (the workspace sidebar).
 */
export function BrandLogo({ href = "/", compact = false, surface, className }: { href?: string; compact?: boolean; surface?: "dark"; className?: string }) {
  const size = compact ? { width: 44, height: 44 } : { width: 221, height: 48 };
  const imageClass = compact ? "h-11 w-11 object-cover object-left" : "h-10 w-auto object-contain";

  return (
    <Link href={href} className={cn("inline-flex items-center gap-3 rounded-md text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50", className)} aria-label="InvoRights home">
      {surface === "dark" ? (
        <Image src="/brand/invorights-logo-dark.png" alt="InvoRights" {...size} className={imageClass} priority />
      ) : (
        <>
          <Image src="/brand/invorights-logo.png" alt="InvoRights" {...size} className={cn(imageClass, "dark:hidden")} priority />
          <Image src="/brand/invorights-logo-dark.png" alt="" aria-hidden="true" {...size} className={cn(imageClass, "hidden dark:block")} priority />
        </>
      )}
      {compact ? <span className="text-xl font-semibold tracking-tight text-foreground">InvoRights</span> : null}
    </Link>
  );
}
