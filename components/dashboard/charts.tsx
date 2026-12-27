"use client";

import { useState } from "react";
import { num } from "@/components/app-ui/kit";
import { cn } from "@/lib/utils";

export interface ActivityDay {
  /** «١٢ ديسمبر» */
  label: string;
  total: number;
  blocked: number;
}

const ALLOWED = "bg-teal-400";
const BLOCKED = "bg-brand-500";

/** A round top for the axis, with a middle line that is round too. */
function niceMax(n: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(n, 4)));
  return [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= n && m % 2 === 0) ?? 10 * p;
}

/**
 * Requests per day: allowed, with the stopped ones at the base. Time runs the way
 * Arabic reads, so the newest day is on the left. Point, drag or use the arrows to
 * read a day; the same numbers are in the table below.
 *
 * [stoppedOnly]: every request here was stopped, so there is nothing to compare it with.
 */
export function ActivityChart({ days, summary, stoppedOnly = false }: { days: ActivityDay[]; summary: string; stoppedOnly?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const n = days.length;
  const max = niceMax(Math.max(...days.map((d) => d.total)));
  const day = picked === null ? null : days[picked];
  const ticks = [0, Math.floor((n - 1) / 3), Math.floor(((n - 1) * 2) / 3), n - 1];

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const fromStart = (box.right - e.clientX) / box.width;
    setPicked(Math.max(0, Math.min(n - 1, Math.floor(fromStart * n))));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (e.key === "Escape") setPicked(null);
    if (!step) return;
    e.preventDefault();
    setPicked((i) => Math.max(0, Math.min(n - 1, i === null ? n - 1 : i + step)));
  };

  return (
    <figure>
      <figcaption className="leading-7 text-ink-700">{summary}</figcaption>

      <div aria-live="polite" className="mt-4 flex min-h-7 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-600">
        {day && <span className="font-extrabold text-brand-800">{day.label}</span>}
        {!stoppedOnly && <Key color={ALLOWED} label="مسموحة" value={day && day.total - day.blocked} />}
        <Key color={BLOCKED} label="أوقفناها" value={day && day.blocked} />
      </div>

      <div className="mt-3 flex gap-2">
        <div aria-hidden className="relative h-44 w-11 shrink-0 text-xs text-ink-500 sm:h-52">
          {[max, max / 2, 0].map((v, i) => (
            <span key={v} className="absolute inset-s-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {num(v)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="group"
            aria-label={`${stoppedOnly ? "ما أوقفناه" : "الطلبات"} في كل يوم. استخدم السهمين يمينًا ويسارًا لقراءة الأيام`}
            tabIndex={0}
            onKeyDown={onKey}
            onPointerDown={pick}
            onPointerMove={pick}
            onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
            className="relative h-44 cursor-crosshair touch-pan-y sm:h-52"
          >
            {[0, 50, 100].map((top) => (
              <span key={top} aria-hidden className={cn("absolute inset-x-0 h-px", top === 100 ? "bg-ink-300" : "bg-ink-100")} style={{ top: `${top}%` }} />
            ))}
            <div aria-hidden className="absolute inset-0 flex">
              {days.map((d, i) => (
                <div
                  key={i}
                  className={cn("flex h-full flex-1 flex-col items-center justify-end px-px transition-opacity sm:px-0.5", picked !== null && picked !== i && "opacity-35")}
                >
                  <span
                    className={cn("w-full max-w-5 rounded-t-[3px]", ALLOWED)}
                    style={{ height: `${((d.total - d.blocked) / max) * 100}%` }}
                  />
                  {d.blocked > 0 && (
                    <span className={cn("w-full max-w-5", stoppedOnly ? "rounded-t-[3px]" : "mt-0.5", BLOCKED)} style={{ height: `${(d.blocked / max) * 100}%` }} />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div aria-hidden className="mt-2 flex justify-between text-xs text-ink-500">
            {[...new Set(ticks)].map((i) => (
              <span key={i}>{days[i].label}</span>
            ))}
          </div>
        </div>
      </div>

      <details className="group mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-bold text-brand-600 underline underline-offset-4">
          عرض الأرقام في جدول
        </summary>
        <div className="mt-1 max-h-72 overflow-y-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-muted text-ink-600">
              <tr>
                {(stoppedOnly ? ["اليوم", "أوقفناها"] : ["اليوم", "كل الطلبات", "أوقفناها"]).map((h) => (
                  <th key={h} scope="col" className="px-3.5 py-2.5 text-start font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums text-ink-700">
              {[...days].reverse().map((d, i) => (
                <tr key={i}>
                  <th scope="row" className="px-3.5 py-2.5 text-start font-bold">
                    {d.label}
                  </th>
                  {!stoppedOnly && <td className="px-3.5 py-2.5">{num(d.total)}</td>}
                  <td className="px-3.5 py-2.5">{num(d.blocked)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function Key({ color, label, value }: { color: string; label: string; value: number | null }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className={cn("size-3 rounded-[3px]", color)} />
      {label}
      {value !== null && <span className="font-extrabold text-brand-800">{num(value)}</span>}
    </span>
  );
}
