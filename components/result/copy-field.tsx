"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** A copyable DNS value. The tap-to-copy interaction removes a real point of
 *  friction (mistyping an IP) — small detail, big confidence gain. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable — the value is still visible to copy manually.
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <div className="text-xs font-bold text-ink-400">{label}</div>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <code className="font-latin text-lg font-semibold tracking-wide text-brand-700">
          {value}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={`نسخ ${label}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
            copied
              ? "bg-mint-100 text-mint-700"
              : "bg-brand-50 text-brand-600 hover:bg-brand-100",
          )}
        >
          {copied ? (
            <>
              <Check className="size-3.5" strokeWidth={3} />
              تم النسخ
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              نسخ
            </>
          )}
        </button>
      </div>
    </div>
  );
}
