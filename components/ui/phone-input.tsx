"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check, Search } from "lucide-react";
import {
  findCountries,
  parsePhone,
  toE164,
  type Country,
} from "@/lib/phone";
import { cn } from "@/lib/utils";

/**
 * A country flag rendered as an image rather than an emoji: flag emojis have no
 * glyphs on Windows (and some Linux) browsers, so `{country.flag}` shows nothing
 * there. flagcdn serves tiny SVGs keyed by the ISO alpha-2 code, which render
 * identically on every platform.
 */
function Flag({ country }: { country: Country }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/${country.code.toLowerCase()}.svg`}
      alt=""
      aria-hidden
      width={22}
      height={16}
      loading="lazy"
      className="h-4 w-5.5 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
    />
  );
}

/**
 * A phone-number field with a country selector (Egypt 🇪🇬 by default). The
 * composed E.164 value ("+201012345678") is exposed two ways:
 *  - as a hidden input under `name`, for plain <form> / FormData submission, and
 *  - via `onChange`, for controlled parents.
 * An empty number stays empty (never a bare "+20").
 */
export function PhoneInput({
  name,
  label,
  required,
  defaultValue,
  onChange,
  className,
}: {
  name?: string;
  label?: string;
  required?: boolean;
  defaultValue?: string;
  onChange?: (e164: string) => void;
  className?: string;
}) {
  const init = parsePhone(defaultValue);
  const [country, setCountry] = useState<Country>(init.country);
  const [national, setNational] = useState(init.national);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  const found = findCountries(query);

  function toggle(next: boolean) {
    setQuery("");
    setOpen(next);
  }

  const e164 = toE164(country.dial, national);

  // Notify controlled parents whenever the composed value changes.
  useEffect(() => {
    onChange?.(e164);
    // onChange identity isn't stable across renders; value is the real signal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e164]);

  // Close the country menu on outside click.
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-bold text-brand-700">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}

      <div
        ref={wrapRef}
        dir="ltr"
        className="relative flex rounded-xl border-2 border-border bg-surface-muted transition-colors focus-within:border-teal-400 focus-within:bg-white"
      >
        {/* Country selector */}
        <button
          type="button"
          onClick={() => toggle(!open)}
          aria-label="اختر رمز الدولة"
          aria-expanded={open}
          className="flex shrink-0 items-center gap-1.5 rounded-s-[0.6rem] pe-2.5 ps-3 text-brand-800 transition-colors hover:bg-black/[0.03]"
        >
          <Flag country={country} />
          <span className="font-latin text-sm font-bold">{country.dial}</span>
          <ChevronDown
            className={cn(
              "size-3.5 text-ink-400 transition-transform",
              open && "rotate-180",
            )}
          />
        </button>

        <span className="my-2 w-px shrink-0 bg-border" />

        {/* National number */}
        <input
          value={national}
          // Keep only digits, and drop a leading zero (many beginners type
          // "01012345678"); the national part should start at "1…".
          onChange={(e) =>
            setNational(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))
          }
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={country.code === "EG" ? "1XX XXX XXXX" : "XXX XXX XXX"}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 font-latin text-brand-800 outline-none placeholder:text-ink-300"
        />

        {name && <input type="hidden" name={name} value={e164} />}

        {/* Country dropdown */}
        {open && (
          <div
            dir="rtl"
            onKeyDown={(e) => e.key === "Escape" && toggle(false)}
            className="absolute left-0 top-full z-30 mt-2 w-72 max-w-full overflow-hidden rounded-2xl border border-border bg-white shadow-lift"
          >
          <label className="flex items-center gap-2 border-b border-border px-3.5 text-ink-500">
            <Search className="size-4 shrink-0" />
            <input
              // On a phone the keyboard would cover the list: only when they tap it.
              autoFocus={window.matchMedia("(pointer: fine)").matches}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter picks the first match, and never sends the form around it.
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                if (query && found[0]) {
                  setCountry(found[0]);
                  toggle(false);
                }
              }}
              aria-label="ابحث عن دولتك"
              placeholder="ابحث عن دولتك"
              className="min-w-0 flex-1 bg-transparent py-3 text-brand-800 outline-none placeholder:text-ink-500"
            />
          </label>
          <ul className="max-h-64 overflow-auto p-1">
            {found.length === 0 && <li className="px-3 py-3 text-sm text-ink-600">لم نجدها. جرّب اسمًا آخر أو رمز الدولة.</li>}
            {found.map((c) => {
              const active = c.code === country.code;
              return (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setCountry(c);
                      toggle(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right transition-colors hover:bg-surface-muted",
                      active && "bg-teal-50",
                    )}
                  >
                    <Flag country={c} />
                    <span className="flex-1 text-sm font-bold text-brand-800">
                      {c.name}
                    </span>
                    <span dir="ltr" className="font-latin text-sm text-ink-600">
                      {c.dial}
                    </span>
                    {active && (
                      <Check className="size-4 text-teal-500" strokeWidth={3} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          </div>
        )}
      </div>
    </div>
  );
}
