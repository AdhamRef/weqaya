"use client";

/**
 * Small, dependency-free charts for the per-profile dashboard — hand-rolled SVG
 * and CSS so they match the product's look exactly and ship almost no JS.
 *
 * - AreaChart : queries-over-time (total vs blocked), with a hover readout.
 * - Donut     : a proportional split (status, encryption, …) with center label.
 * - BarList   : ranked horizontal bars (top domains, devices, countries, …).
 */

import { useState } from "react";
import { formatCount } from "@/lib/protection-status";
import { cn } from "@/lib/utils";

const COLORS = {
  total: "var(--color-teal-400)",
  blocked: "var(--color-brand-500)",
  allowed: "var(--color-mint-400)",
  track: "var(--color-ink-100)",
};

/* ── Area chart: queries over time ─────────────────── */

const W = 640;
const H = 200;
const PAD = 6;

function areaPath(values: number[], max: number): string {
  const n = values.length;
  if (n === 0 || max <= 0) return "";
  const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => PAD + (1 - v / max) * (H - PAD * 2);
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" L ");
  return `M 0,${H} L ${line} L ${W},${H} Z`;
}

function linePath(values: number[], max: number): string {
  const n = values.length;
  if (n === 0 || max <= 0) return "";
  const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => PAD + (1 - v / max) * (H - PAD * 2);
  return "M " + values.map((v, i) => `${x(i)},${y(v)}`).join(" L ");
}

export function AreaChart({
  times,
  total,
  blocked,
}: {
  times: string[];
  total: number[];
  blocked: number[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const n = total.length;
  const max = Math.max(1, ...total);

  if (n === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl bg-surface-muted text-sm font-bold text-ink-400">
        لا توجد بيانات كافية لعرض الرسم بعد
      </div>
    );
  }

  const label = (iso: string) => {
    const t = Date.parse(iso);
    if (Number.isNaN(t)) return "";
    const d = new Date(t);
    return `${d.getUTCHours().toString().padStart(2, "0")}:00 · ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  };

  const hx = hover === null ? 0 : n === 1 ? W / 2 : (hover / (n - 1)) * W;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-52 w-full"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          setHover(Math.max(0, Math.min(n - 1, Math.round(ratio * (n - 1)))));
        }}
      >
        <defs>
          <linearGradient id="areaTotal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.total} stopOpacity="0.35" />
            <stop offset="100%" stopColor={COLORS.total} stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="areaBlocked" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.blocked} stopOpacity="0.35" />
            <stop offset="100%" stopColor={COLORS.blocked} stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* horizontal guides */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={W}
            y1={PAD + f * (H - PAD * 2)}
            y2={PAD + f * (H - PAD * 2)}
            stroke="var(--color-ink-100)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        <path d={areaPath(total, max)} fill="url(#areaTotal)" />
        <path d={areaPath(blocked, max)} fill="url(#areaBlocked)" />
        <path
          d={linePath(total, max)}
          fill="none"
          stroke={COLORS.total}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        <path
          d={linePath(blocked, max)}
          fill="none"
          stroke={COLORS.blocked}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />

        {hover !== null && (
          <line
            x1={hx}
            x2={hx}
            y1="0"
            y2={H}
            stroke="var(--color-ink-300)"
            strokeWidth="1"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* Hover readout */}
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-border bg-white px-3 py-2 text-center shadow-card"
          style={{ insetInlineStart: `${(hx / W) * 100}%` }}
        >
          {times[hover] && (
            <div className="font-latin text-[11px] font-bold text-ink-400">
              {label(times[hover])}
            </div>
          )}
          <div className="mt-0.5 flex items-center justify-center gap-1 text-xs font-bold text-teal-700">
            <span className="size-2 rounded-full" style={{ background: COLORS.total }} />
            {formatCount(total[hover])} طلب
          </div>
          <div className="flex items-center justify-center gap-1 text-xs font-bold text-brand-700">
            <span className="size-2 rounded-full" style={{ background: COLORS.blocked }} />
            {formatCount(blocked[hover])} محجوب
          </div>
        </div>
      )}

      <div className="mt-2 flex items-center justify-center gap-5 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 text-teal-700">
          <span className="size-2.5 rounded-full" style={{ background: COLORS.total }} />
          إجمالي الطلبات
        </span>
        <span className="inline-flex items-center gap-1.5 text-brand-700">
          <span className="size-2.5 rounded-full" style={{ background: COLORS.blocked }} />
          المحجوبة
        </span>
      </div>
    </div>
  );
}

/* ── Donut: proportional split ─────────────────────── */

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function Donut({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 60;
  const C = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 150 150" className="size-36 shrink-0 -rotate-90">
        <circle cx="75" cy="75" r={r} fill="none" stroke="var(--color-ink-100)" strokeWidth="16" />
        {total > 0 &&
          segments.map((seg) => {
            const frac = seg.value / total;
            const dash = frac * C;
            const el = (
              <circle
                key={seg.label}
                cx="75"
                cy="75"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return el;
          })}
        <g className="rotate-90" style={{ transformOrigin: "75px 75px" }}>
          <text x="75" y="70" textAnchor="middle" className="fill-brand-800 font-latin text-[22px] font-extrabold">
            {centerValue}
          </text>
          <text x="75" y="90" textAnchor="middle" className="fill-ink-400 text-[10px] font-bold">
            {centerLabel}
          </text>
        </g>
      </svg>
      <div className="space-y-2">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-2 text-sm">
            <span className="size-3 shrink-0 rounded-sm" style={{ background: seg.color }} />
            <span className="font-bold text-ink-600">{seg.label}</span>
            <span className="font-latin font-bold text-brand-800">
              {formatCount(seg.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Bar list: ranked horizontal bars ──────────────── */

export interface BarItem {
  label: string;
  value: number;
  sub?: string;
  leading?: string;
  mono?: boolean;
}

export function BarList({
  items,
  color = "var(--color-teal-400)",
  empty = "لا توجد بيانات بعد",
}: {
  items: BarItem[];
  color?: string;
  empty?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center text-sm font-bold text-ink-400">
        {empty}
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {items.map((it) => (
        <div key={it.label + (it.sub ?? "")}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="flex min-w-0 items-center gap-1.5">
              {it.leading && <span className="shrink-0 text-base leading-none">{it.leading}</span>}
              <span
                className={cn(
                  "truncate text-sm font-bold text-ink-700",
                  it.mono && "font-latin",
                )}
                dir={it.mono ? "ltr" : undefined}
                title={it.label}
              >
                {it.label}
              </span>
              {it.sub && <span className="shrink-0 text-xs text-ink-400">{it.sub}</span>}
            </span>
            <span className="shrink-0 font-latin text-sm font-extrabold text-brand-800">
              {formatCount(it.value)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-100">
            <div
              className="h-full rounded-full"
              style={{ width: `${(it.value / max) * 100}%`, background: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
