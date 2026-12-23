import Link from "next/link";
import { ChevronLeft, Hourglass } from "lucide-react";
import { cn } from "@/lib/utils";

/** A requested block-off, visible outside the settings. One line, one place to decide. */
export function WaitingLine({ text, href, className }: { text: string; href: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-11 items-center gap-2.5 rounded-xl bg-amber-50 px-3.5 py-2 text-sm font-bold leading-6 text-amber-900 ring-1 ring-amber-200 transition-colors hover:bg-amber-100",
        className,
      )}
    >
      <Hourglass className="size-4.5 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{text}</span>
      <ChevronLeft className="size-4.5 shrink-0" />
    </Link>
  );
}
