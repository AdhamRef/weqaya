import Link from "next/link";
import { ShieldFace } from "@/components/ui/shield-face";
import { cn } from "@/lib/utils";

/** The Weqaya shield mark: the logo, gently alive. */
export function LogoMark({ className }: { className?: string }) {
  return <ShieldFace mood="wink" className={cn("h-9 w-auto shrink-0", className)} />;
}

/** Full lockup: shield + Arabic wordmark. */
export function Logo({
  className,
  showWordmark = true,
  wordmarkClassName,
}: {
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="وقاية — الصفحة الرئيسية"
    >
      <LogoMark />
      {showWordmark && (
        <span className={cn("text-2xl font-extrabold tracking-tight text-brand-700 transition-colors", wordmarkClassName)}>
          وقاية
        </span>
      )}
    </Link>
  );
}
