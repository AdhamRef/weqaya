"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "ما هي وقاية بالضبط؟",
    a: "وقاية منصة ترشدك لحماية أجهزتك وعائلتك من المحتوى الضار على الإنترنت. نطرح عليك أسئلة بسيطة، نوصيك بأفضل حل يناسب وضعك، ثم نرشدك خطوة بخطوة لتفعيله — دون أن تحتاج أي خبرة تقنية.",
  },
  {
    q: "كم يستغرق الأمر؟",
    a: "أغلب الناس ينهون الإعداد في أقل من ٣ دقائق. تجيب عن خمسة أسئلة قصيرة، تحصل على توصيتك فورًا، ثم تتبع دليلًا مصورًا بسيطًا لجهازك.",
  },
  {
    q: "هل أحتاج معرفة تقنية؟",
    a: "أبدًا. صممنا كل شيء لغير التقنيين. وإن لم ترغب في فعل أي شيء بنفسك، يمكنك طلب المساعدة وسيتولى فريقنا إتمام الإعداد نيابةً عنك.",
  },
  {
    q: "هل الخدمة مجانية؟",
    a: "نعم. التوصية والإرشاد مجانيان بالكامل، ومزودات الحماية التي نوصي بها تقدّم خططًا مجانية ممتازة. نخبرك بوضوح إن كان أي خيار مدفوعًا.",
  },
  {
    q: "كيف تعمل الحماية؟",
    a: "نعتمد على تقنية DNS الآمن: عند محاولة الوصول إلى موقع ضار، يُحجب قبل أن يُحمَّل أصلًا. لا تطبيقات ثقيلة ولا إبطاء للإنترنت — مجرد إعداد بسيط تُدخله مرة واحدة.",
  },
  {
    q: "ماذا يحدث بعد أن أضغط ابدأ؟",
    a: "نأخذك في رحلة قصيرة وواضحة: أسئلة بسيطة، ثم توصية مع شرح لسبب اختيارها، ثم خيار أن تُفعّلها بنفسك بإرشادنا أو أن نساعدك. لا مفاجآت.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-border overflow-hidden rounded-3xl border border-border bg-white shadow-soft">
      {FAQS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-right transition-colors hover:bg-brand-50/50"
            >
              <span className="text-lg font-bold text-brand-800">{item.q}</span>
              <ChevronDown
                className={cn(
                  "size-5 shrink-0 text-teal-500 transition-transform duration-300",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            <div
              className={cn(
                "grid transition-all duration-300 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 leading-8 text-ink-600">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
