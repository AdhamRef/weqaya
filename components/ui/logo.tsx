import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The Weqaya shield mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/weqaya_logo.png"
      alt="وقاية"
      width={728}
      height={820}
      priority
      className={cn("h-9 w-auto", className)}
    />
  );
}

/** Full lockup: shield + Arabic wordmark. */
export function Logo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="وقاية — الصفحة الرئيسية"
    >
      <LogoMark />
      {showWordmark && (
        <span className="text-2xl font-extrabold tracking-tight text-brand-700">
          وقاية
        </span>
      )}
    </Link>
  );
}
