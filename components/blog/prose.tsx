import {
  Lightbulb,
  ShieldCheck,
  TriangleAlert,
  ListChecks,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Article typography wrapper. Styles plain semantic HTML (h2/p/ul/blockquote…)
 * via the `.article-prose` rules in globals.css, so article bodies can be
 * written as clean, readable JSX with no per-element classes.
 */
export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="article-prose">{children}</div>;
}

/** A highlighted aside — tip / note / warning — to break up long reads. */
export function Callout({
  tone = "mint",
  title,
  children,
}: {
  tone?: "mint" | "brand" | "amber" | "teal";
  title?: string;
  children: React.ReactNode;
}) {
  const map = {
    mint: { cls: "border-mint-200 bg-mint-50", icon: Lightbulb, ic: "text-mint-600" },
    brand: { cls: "border-brand-100 bg-brand-50", icon: ShieldCheck, ic: "text-brand-500" },
    amber: { cls: "border-amber-200 bg-amber-50", icon: TriangleAlert, ic: "text-amber-600" },
    teal: { cls: "border-teal-100 bg-teal-50", icon: Info, ic: "text-teal-600" },
  }[tone];
  const Icon = map.icon;
  return (
    <div className={cn("my-7 flex gap-4 rounded-2xl border p-5", map.cls)}>
      <Icon className={cn("mt-0.5 size-6 shrink-0", map.ic)} />
      <div className="min-w-0">
        {title && (
          <p className="mb-1 font-extrabold text-brand-800">{title}</p>
        )}
        <div className="leading-8 text-ink-600 [&>p]:m-0">{children}</div>
      </div>
    </div>
  );
}

/** A compact "key takeaways" box — great for featured snippets and skimmers. */
export function KeyTakeaways({ items }: { items: string[] }) {
  return (
    <div className="my-8 rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <ListChecks className="size-5" />
        </span>
        <h2 className="m-0 text-lg font-extrabold text-brand-800">
          أبرز النقاط
        </h2>
      </div>
      <ul className="space-y-3 ps-0!">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-3 leading-8 text-ink-600 ps-0! before:hidden!">
            <ShieldCheck className="mt-1.5 size-5 shrink-0 text-teal-600" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
