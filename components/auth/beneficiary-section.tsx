"use client";

import { HeartHandshake } from "lucide-react";
import {
  BENEFICIARY_COPY,
  BENEFICIARY_NOTE,
  type BeneficiaryKind,
} from "@/lib/beneficiary";
import { cn } from "@/lib/utils";

export interface BeneficiaryValue {
  name: string;
  phone: string;
}

export const emptyBeneficiary: BeneficiaryValue = { name: "", phone: "" };

const inputCls =
  "w-full rounded-xl border-2 border-border bg-white px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400";

/**
 * Shown when the person picked an audience meaning the protection is for someone
 * else (an individual, or another family). Asks — optionally but with a caring,
 * convincing reason — for that person's full name + phone.
 */
export function BeneficiarySection({
  kind,
  value,
  onChange,
}: {
  kind: BeneficiaryKind;
  value: BeneficiaryValue;
  onChange: (v: BeneficiaryValue) => void;
}) {
  const copy = BENEFICIARY_COPY[kind];

  return (
    <div className="rounded-2xl border-2 border-teal-200 bg-teal-50/40 p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-400 text-white">
          <HeartHandshake className="size-5" />
        </span>
        <div>
          <p className="text-sm font-extrabold text-brand-800">{copy.title}</p>
          <p className="text-xs font-bold text-teal-700">
            نحتاجها لمتابعة حمايته والتواصل عند الحاجة
          </p>
        </div>
      </div>

      <div className="mt-3.5 space-y-3">
        <div>
          <label className="mb-1 block text-sm font-bold text-brand-700">
            {copy.nameLabel}
          </label>
          <input
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            maxLength={80}
            placeholder={copy.namePlaceholder}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-brand-700">
            {copy.phoneLabel}
          </label>
          <input
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            dir="ltr"
            inputMode="tel"
            maxLength={30}
            placeholder="+20 1XX XXX XXXX"
            className={cn(inputCls, "text-right")}
          />
        </div>
        <p className="rounded-xl border border-teal-100 bg-white/70 px-3.5 py-2.5 text-xs leading-6 text-ink-500">
          <span className="font-bold text-teal-700">لماذا نطلب هذا؟ </span>
          {BENEFICIARY_NOTE}
        </p>
      </div>
    </div>
  );
}

/** Both fields present + valid. */
export function beneficiaryReady(v: BeneficiaryValue): boolean {
  return v.name.trim().length >= 2 && v.phone.replace(/\D/g, "").length >= 6;
}

/** One field filled but the pair isn't valid yet — worth a gentle nudge. */
export function beneficiaryPartial(v: BeneficiaryValue): boolean {
  const touched = v.name.trim().length > 0 || v.phone.trim().length > 0;
  return touched && !beneficiaryReady(v);
}
