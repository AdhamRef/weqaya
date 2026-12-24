"use client";

import { useId, useState } from "react";
import { Check, Lock, Plus, X } from "lucide-react";
import { Pill, btn, field, iconBtn } from "@/components/app-ui/kit";
import { cleanDomain } from "@/lib/nextdns-settings";
import { cn } from "@/lib/utils";

/** What sits beside an item: not saved yet, or waiting for something. */
export type Mark = { tone: "wait" | "info"; text: string } | undefined;

export function Rows({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-border border-t border-border", className)}>{children}</ul>;
}

/** One thing that is on or off. The whole row is the switch; a locked one is only read. */
export function SwitchRow({
  title,
  desc,
  on,
  onWord = "مفعّل",
  offWord = "متوقف",
  covered,
  onToggle,
  recommended,
  locked,
  mark,
  logo,
  ltr,
}: {
  title: string;
  desc?: string;
  on: boolean;
  /** The state in a word. */
  onWord?: string;
  offWord?: string;
  /** On because of something else: shown as on, and changed there, not here. */
  covered?: boolean;
  onToggle: () => void;
  recommended?: boolean;
  locked?: boolean;
  mark?: Mark;
  logo?: string;
  ltr?: boolean;
}) {
  const id = useId();
  const body = (
    <>
      {logo && (
        <span aria-hidden className="size-8 shrink-0 overflow-hidden rounded-lg bg-ink-100 p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={24} height={24} loading="lazy" onError={(e) => (e.currentTarget.parentElement!.hidden = true)} className="size-full object-contain" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <bdi id={id} className={cn("font-bold text-brand-800", ltr && "font-latin")}>
            {title}
          </bdi>
          {recommended && !on && (
            <Pill tone="info" dot={false}>
              ننصح به
            </Pill>
          )}
          {mark && <Pill tone={mark.tone}>{mark.text}</Pill>}
        </span>
        {desc && <span className="mt-0.5 block text-sm leading-6 text-ink-600">{desc}</span>}
      </span>
      {locked ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-ink-600">
          <Lock className="size-4" />
          دائمًا
        </span>
      ) : (
        <>
          {/* A covered row says why it's on under its name. */}
          {!covered && (
            <span aria-hidden className={cn("shrink-0 text-sm font-bold", on ? "text-mint-700" : "text-ink-600")}>
              {on ? onWord : offWord}
            </span>
          )}
          <span
            aria-hidden
            className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-mint-600" : "bg-ink-400", covered && "opacity-50")}
          >
            <span
              className={cn(
                "absolute top-1 flex size-5 items-center justify-center rounded-full bg-white shadow-soft transition-[inset-inline-start]",
                on ? "inset-s-6" : "inset-s-1",
              )}
            >
              {on && <Check className="size-3.5 text-mint-700" strokeWidth={3.5} />}
            </span>
          </span>
        </>
      )}
    </>
  );
  const cls = "flex min-h-14 w-full items-center gap-3.5 px-5 py-3 text-start";
  return (
    <li>
      {locked || covered ? (
        <div className={cls}>{body}</div>
      ) : (
        <button type="button" role="switch" aria-checked={on} aria-labelledby={id} onClick={onToggle} className={cn(cls, "transition-colors hover:bg-surface-muted")}>
          {body}
        </button>
      )}
    </li>
  );
}

/** Why a typed address can't be used, or null when it can. */
function siteError(raw: string, items: string[]): string | null {
  const text = raw.trim();
  if (!text) return "اكتب اسم الموقع أولًا.";
  const site = cleanDomain(text);
  if (!site || site.split(".").some((part) => !part || part.startsWith("-") || part.endsWith("-"))) {
    return /^[a-z0-9-]+$/i.test(text)
      ? `الاسم ناقص. اكتبه كاملًا، مثل ${text.toLowerCase()}.com`
      : "هذا ليس اسم موقع. اكتبه بالإنجليزية كما يظهر في المتصفح، مثل example.com";
  }
  return items.includes(site) ? `${site} موجود في القائمة بالفعل.` : null;
}

export function SiteList({
  label,
  items,
  onAdd,
  onRemove,
  mark,
  isLocked,
  empty,
}: {
  label: string;
  items: string[];
  /** Left out when this person can only look and remove. */
  onAdd?: (site: string) => void;
  onRemove: (site: string) => void;
  mark: (site: string) => Mark;
  /** Can't be removed here. */
  isLocked?: (site: string) => boolean;
  empty: string;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const problem = siteError(value, items);
    setError(problem);
    if (problem) return;
    onAdd?.(cleanDomain(value)!);
    setValue("");
  }

  return (
    <>
      {onAdd && <form onSubmit={add} noValidate className="px-5 pb-5">
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-ink-700">
          {label}
        </label>
        <div className="flex gap-2">
          <input
            id={id}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            dir="ltr"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="example.com"
            aria-invalid={error !== null}
            aria-describedby={error ? `${id}-error` : undefined}
            className={cn(field, "min-w-0", error && "border-red-500! focus:border-red-500! focus:ring-red-100")}
          />
          <button type="submit" className={btn("soft", "shrink-0 px-4")}>
            <Plus className="size-4.5" />
            أضف
          </button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-bold leading-6 text-red-700">
            {error}
          </p>
        )}
      </form>}
      {items.length === 0 ? (
        <p className="border-t border-border px-5 py-5 text-sm text-ink-600">{empty}</p>
      ) : (
        <Rows>
          {items.map((site) => {
            const m = mark(site);
            return (
              <li key={site} className="flex items-center gap-3 py-2 pe-3 ps-5">
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                  <bdi dir="ltr" className="min-w-0 break-all font-bold text-brand-800">
                    {site}
                  </bdi>
                  {m && <Pill tone={m.tone}>{m.text}</Pill>}
                </span>
                {isLocked?.(site) ? (
                  <Lock aria-hidden className="m-3 size-4 shrink-0 text-ink-600" />
                ) : (
                  <button
                    type="button"
                    onClick={() => onRemove(site)}
                    aria-label={`إزالة ${site}`}
                    title="إزالة"
                    className={cn(iconBtn, "border-transparent! bg-transparent text-ink-500")}
                  >
                    <X className="size-5" />
                  </button>
                )}
              </li>
            );
          })}
        </Rows>
      )}
    </>
  );
}
