import type { Metadata } from "next";
import { Info } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";
import { BLOCK_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "المزودات" };

export default function AdminProvidersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          مزودات الحماية
        </h1>
        <p className="mt-1 text-ink-500">
          كتالوج الحلول التي يوصي بها محرك التوصية.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-2xl bg-brand-50 p-4 text-sm leading-6 text-brand-700">
        <Info className="mt-0.5 size-4 shrink-0" />
        <span>
          الكتالوج يُدار حاليًا من الشيفرة. التحرير المباشر من لوحة الإدارة ضمن
          خارطة الطريق — البنية جاهزة لنقله إلى قاعدة البيانات دون تغيير أي شيء آخر.
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {PROVIDERS.map((p) => (
          <div
            key={p.id}
            className="rounded-3xl border border-border bg-white p-6 shadow-soft"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-brand-800">{p.name}</h2>
                <p className="font-latin text-xs text-ink-400">{p.vendor}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-1.5">
                <Badge>{p.free ? "مجاني" : "مدفوع"}</Badge>
                {p.requiresAccount && <Badge>حساب</Badge>}
                {p.customizable && <Badge>مخصّص</Badge>}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.blocks.map((b) => (
                <span
                  key={b}
                  className="rounded-full bg-mint-50 px-2.5 py-1 text-xs font-bold text-mint-700"
                >
                  {BLOCK_LABELS[b]}
                </span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border pt-4 text-center">
              <Metric label="حماية" value={p.ratings.protection} />
              <Metric label="خصوصية" value={p.ratings.privacy} />
              <Metric label="سرعة" value={p.ratings.speed} />
              <Metric label="سهولة" value={p.ratings.ease} />
            </div>

            <div className="mt-4 font-latin text-sm text-ink-500" dir="ltr">
              {p.ipv4[0]} · {p.ipv4[1]}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600">
      {children}
    </span>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="font-latin text-xl font-extrabold text-brand-700">{value}</div>
      <div className="text-xs text-ink-400">{label}</div>
    </div>
  );
}
