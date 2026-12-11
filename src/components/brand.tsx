import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function Brand({
  className,
  compact = false,
  href = "/",
}: {
  className?: string;
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Make it shine home"
      className={cn("inline-flex items-center gap-2 text-foreground", className)}
    >
      <Image
        src="/logo-mark.png"
        alt=""
        width={32}
        height={32}
        priority
        className="size-8 shrink-0 object-contain"
      />
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-[15px] font-semibold tracking-[-0.02em]">
            Make it shine
          </span>
          <span className="mt-1 font-mono text-[9px] tracking-[0.22em] text-muted-foreground">
            MONTHLY PRACTICE
          </span>
        </span>
      ) : null}
    </Link>
  );
}
