import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  tone = "light",
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  align?: "center" | "start";
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <Reveal
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-right",
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold",
          dark ? "bg-white/10 text-mint-200" : "bg-mint-100 text-mint-700",
        )}
      >
        {eyebrow}
      </span>
      <h2
        className={cn(
          "mt-4 text-balance text-2xl font-extrabold leading-tight tracking-tight sm:mt-5 sm:text-4xl",
          dark ? "text-white" : "text-brand-800",
        )}
      >
        {title}
      </h2>
      <p
        className={cn(
          "mt-3 text-pretty text-base leading-7 sm:mt-4 sm:text-lg sm:leading-8",
          dark ? "text-brand-100" : "text-ink-500",
        )}
      >
        {subtitle}
      </p>
    </Reveal>
  );
}
