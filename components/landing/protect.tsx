import { Ban, Plus, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { Icon } from "@/components/icon";
import { SectionHeading } from "@/components/landing/section-heading";
import { MediaFrame } from "@/components/landing/media-frame";
import { BLOCK_LABELS } from "@/lib/types";

// What you can put on your custom block list — leading with what matters most.
const PROTECT: { label: string; icon: string }[] = [
  { label: BLOCK_LABELS.pornography, icon: "ShieldOff" },
  { label: BLOCK_LABELS.gambling, icon: "Dice5" },
  { label: BLOCK_LABELS.dating, icon: "Heart" },
  { label: BLOCK_LABELS.violence, icon: "Swords" },
  { label: BLOCK_LABELS.malware, icon: "Bug" },
  { label: "تطبيقات بعينها", icon: "Smartphone" },
  { label: "مواقع تكتبها أنت", icon: "Globe" },
];

// Illustrative rows for the "block list" mock — copy only, not live data.
const BLOCKED_ROWS = [
  { label: BLOCK_LABELS.pornography, icon: "ShieldOff" },
  { label: BLOCK_LABELS.gambling, icon: "Dice5" },
  { label: "تطبيق تختاره أنت", icon: "Smartphone" },
];

export function Protect() {
  return (
    <section id="protect" className="scroll-mt-20 bg-surface-muted py-12 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="تحكّم كامل"
          title="احجب ما يؤذي القلب والبيت"
          subtitle="من الإباحية والمحتوى الضار، إلى التطبيقات والمواقع التي تقلقك — أنت تختار، ونحن نحجب. والقائمة كلها بيدك، تعدّلها متى شئت."
        />

        <div className="mt-8 grid items-start gap-6 sm:mt-12 lg:grid-cols-[0.85fr_1fr] lg:gap-10">
          {/* ── Visual: the protection, made tangible ── */}
          <Reveal className="lg:sticky lg:top-24">
            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-linear-to-br from-mint-200/40 to-teal-200/30 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-4xl bg-white p-2.5 shadow-lift ring-1 ring-ink-100">
                <div className="relative">
                  <MediaFrame
                    src="/img3.webp"
                    alt="طفل يتصفّح هاتفه داخل درع حماية وقاية"
                    hint="طفل/عائلة داخل درع حماية — لقطة دافئة داخل البيت"
                    ratio="aspect-4/3"
                    className="rounded-3xl"
                  />
                  {/* Blocked badge floating over the art */}
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-card backdrop-blur">
                    <span className="flex size-5 items-center justify-center rounded-full bg-red-50 text-danger">
                      <Ban className="size-3" strokeWidth={3} />
                    </span>
                    حُجب المحتوى الضار
                  </span>
                </div>

                {/* Block-list mock */}
                <div className="px-2 pb-2 pt-4">
                  <div className="flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-2 text-sm font-extrabold text-brand-800">
                      <ShieldCheck className="size-4 text-mint-500" />
                      قائمة الحجب
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-2 py-0.5 text-[11px] font-bold text-mint-700">
                      <span className="size-1.5 animate-pulse rounded-full bg-mint-500" />
                      نشطة على كل الأجهزة
                    </span>
                  </div>

                  <ul className="mt-3 space-y-2">
                    {BLOCKED_ROWS.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-center gap-3 rounded-2xl bg-ink-50 px-3 py-2.5 ring-1 ring-ink-100"
                      >
                        <span className="flex size-7 items-center justify-center rounded-lg bg-white text-teal-500 shadow-soft">
                          <Icon name={row.icon} className="size-4" />
                        </span>
                        <span className="text-sm font-bold text-brand-700">
                          {row.label}
                        </span>
                        <span className="ms-auto text-[11px] font-bold text-mint-600">
                          محجوب
                        </span>
                      </li>
                    ))}
                    <li className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 px-3 py-2.5 text-brand-500">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-brand-50">
                        <Plus className="size-4" />
                      </span>
                      <span className="text-sm font-bold">أضِف ما تشاء…</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </Reveal>

          {/* ── The categories ── */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {PROTECT.map((item, i) => (
              <Reveal key={item.label} delay={i * 60}>
                <div className="group flex h-full flex-col items-center rounded-3xl border border-border bg-white p-4 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-mint-200 hover:shadow-card sm:p-6">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-mint-50 to-teal-50 text-teal-500 transition-transform duration-300 group-hover:scale-110 sm:size-14">
                    <Icon name={item.icon} className="size-6 sm:size-7" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-brand-800 sm:mt-4 sm:text-base">
                    {item.label}
                  </h3>
                </div>
              </Reveal>
            ))}
            <Reveal delay={PROTECT.length * 60}>
              <a
                href="/start"
                className="flex h-full min-h-32 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-4 text-center transition-colors hover:border-brand-300 hover:bg-brand-50 sm:p-6"
              >
                <span className="font-bold text-brand-600">وأنت تختار الباقي</span>
                <span className="mt-1 text-sm text-ink-500">ابدأ حمايتك الآن</span>
              </a>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
