"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Search, SearchX, X } from "lucide-react";
import { btn, field, num } from "@/components/app-ui/kit";
import { cn } from "@/lib/utils";

/**
 * A filter kept in the address without asking the server again, so a refresh and
 * the back button return to the same list.
 */
export function useAddressState<K extends string>(defaults: Record<K, string>) {
  const params = useSearchParams();
  const read = () =>
    Object.fromEntries(Object.entries<string>(defaults).map(([k, v]) => [k, params.get(k) ?? v])) as Record<K, string>;
  const [values, setValues] = useState(read);
  const query = new URLSearchParams(
    Object.entries<string>(values).filter(([k, v]) => v && v !== defaults[k as K]),
  ).toString();

  // A menu link or the back button changed the address: follow it. What we wrote ourselves is not news.
  const address = params.toString();
  const [seen, setSeen] = useState(address);
  const [written, setWritten] = useState(address);
  if (address !== seen) {
    setSeen(address);
    if (address !== written) {
      setWritten(address);
      setValues(read());
    }
  }

  // Waits for a pause in typing: Safari refuses too many address changes in a row.
  useEffect(() => {
    if (query === written) return;
    const t = setTimeout(() => {
      setWritten(query);
      window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
    }, 250);
    return () => clearTimeout(t);
  }, [query, written]);

  return [values, (patch: Partial<Record<K, string>>) => setValues((v) => ({ ...v, ...patch }))] as const;
}

export function SearchBox({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Says what can be searched for. */
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute inset-s-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-500" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={label}
        className={cn(field, "pe-12 ps-11 placeholder:text-ink-500")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="امسح البحث"
          className="absolute inset-e-0 top-0 flex size-11 items-center justify-center text-ink-500 hover:text-brand-700"
        >
          <X className="size-4.5" />
        </button>
      )}
    </div>
  );
}

/** Looks like the shared TabLinks, but filters what is already on the page. */
export function FilterTabs({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { value: string; label: string; count: number }[];
}) {
  return (
    <div role="group" aria-label={label} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <div className="flex w-max gap-1 rounded-2xl bg-ink-100 p-1">
        {items.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={t.value === value}
            onClick={() => onChange(t.value)}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-sm font-bold transition-colors sm:px-4",
              t.value === value ? "bg-white text-brand-800 shadow-soft" : "text-ink-600 hover:text-brand-700",
            )}
          >
            {t.label}
            <span className="font-normal">{num(t.count)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SortSelect({
  value,
  onChange,
  items,
}: {
  value: string;
  onChange: (v: string) => void;
  items: { value: string; label: string }[];
}) {
  return (
    <div className="relative shrink-0">
      <select
        aria-label="الترتيب"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(field, "w-auto cursor-pointer appearance-none pe-10 font-bold")}
      >
        {items.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute inset-e-3 top-1/2 size-4.5 -translate-y-1/2 text-ink-500" />
    </div>
  );
}

/** The list has people in it, but none that fit the search and the filter. */
export function NoMatch({ what, onReset }: { what: string; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <SearchX className="size-9 text-ink-400" />
      <p className="mt-3 font-extrabold text-brand-800">{what}</p>
      <p className="mt-1 text-sm text-ink-600">جرّب اسمًا أقصر أو جزءًا من الرقم.</p>
      <button type="button" onClick={onReset} className={btn("outline", "mt-4")}>
        اعرض الكل
      </button>
    </div>
  );
}

const PAGE = 50;

/** Long lists open 50 at a time. Starts over whenever the filter changes. */
export function usePaged<T>(rows: T[], key: string) {
  const [state, setState] = useState({ key, shown: PAGE });
  const shown = state.key === key ? state.shown : PAGE;
  const rest = rows.length - shown;
  return {
    rows: rows.slice(0, shown),
    more:
      rest > 0 ? (
        <div className="border-t border-border p-4 text-center">
          <button type="button" onClick={() => setState({ key, shown: shown + PAGE })} className={btn("outline")}>
            اعرض المزيد (باقي {num(rest)})
          </button>
        </div>
      ) : null,
  };
}
