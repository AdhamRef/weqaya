"use client";

import { HeartHandshake } from "lucide-react";
import {
  BENEFICIARY_COPY,
  BENEFICIARY_NOTE,
  type BeneficiaryKind,
} from "@/lib/beneficiary";
import { PhoneInput } from "@/components/ui/phone-input";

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
            الاسم يكفي، والرقم اختياري للتواصل عند الحاجة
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
        <PhoneInput
          label={copy.phoneLabel}
          defaultValue={value.phone}
          onChange={(phone) => onChange({ ...value, phone })}
        />
        <p className="rounded-xl border border-teal-100 bg-white/70 px-3.5 py-2.5 text-xs leading-6 text-ink-500">
          <span className="font-bold text-teal-700">لماذا نطلب هذا؟ </span>
          {BENEFICIARY_NOTE}
        </p>
      </div>
    </div>
  );
}

/** Ready to submit: the name is required; the phone is optional but, if the
 *  parent started typing one, it must look like a real number. */
export function beneficiaryReady(v: BeneficiaryValue): boolean {
  const nameOk = v.name.trim().length >= 2;
  const digits = v.phone.replace(/\D/g, "");
  const phoneOk = digits.length === 0 || digits.length >= 6;
  return nameOk && phoneOk;
}

/** A phone was started but isn't a valid number yet — worth a gentle nudge. */
export function beneficiaryPartial(v: BeneficiaryValue): boolean {
  const digits = v.phone.replace(/\D/g, "");
  return digits.length > 0 && digits.length < 6;
}
