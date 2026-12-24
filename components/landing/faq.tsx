import { Plus } from "lucide-react";
import { FAQS } from "@/lib/faq-data";

/** Plain details/summary: opens without scripts, and the browser's own search finds the answers. */
export function Faq() {
  return (
    <div>
      {FAQS.map((item, i) => (
        <details key={item.q} open={i === 0} className="group border-b border-ink-200">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-extrabold leading-8 text-brand-800 transition-colors hover:text-teal-700 sm:text-xl [&::-webkit-details-marker]:hidden">
            {item.q}
            <Plus className="size-6 shrink-0 text-teal-500 transition-transform duration-300 group-open:rotate-45" strokeWidth={1.75} />
          </summary>
          <p className="max-w-2xl pb-7 text-pretty text-[1.0625rem] leading-9 text-ink-700">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
