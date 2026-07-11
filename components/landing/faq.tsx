"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "ما هي وقاية بالضبط؟",
    a: "وقاية منصّة تبني لك حصن حماية خاصًا بك ولأهلك ضد الإباحية والمحتوى الضار. تختار ما تريد منعه — محتوى، تطبيقات، أو مواقع محددة — فنجهّزه لك في ثوانٍ ونرشدك لتفعيله على أجهزتك. وتبقى بيدك تعدّله متى شئت.",
  },
  {
    q: "هل هي مجانية فعلًا؟",
    a: "نعم، مجانية ١٠٠٪ — كل المزايا بلا رسوم خفية ولا إعلانات ولا حدود. نؤمن أن حماية أهلك أمانةٌ لا تُشترى، وأن سلامة البيوت حقٌّ للجميع.",
  },
  {
    q: "كيف تكسبون إن كانت مجانية؟ أين المقابل؟",
    a: "لا يوجد مقابل خفيّ. وقاية مشروع غايته حماية البيوت، لا شركة تبيع منتجًا: لا نعرض إعلانات، ولا نبيع بياناتك، ولا نطلب بطاقة بنكية. نتحمّل تكلفة تشغيله احتسابًا للأجر، لأن حماية الأجيال أمانة نصونها.",
  },
  {
    q: "ما الذي يمكنني حجبه؟",
    a: "الإباحية والمحتوى الضار والعنف والمقامرة والمواعدة، أو تطبيقات بعينها (كتيك توك وإنستغرام وغيرها)، أو مواقع محددة تكتبها بنفسك. القائمة كلها بين يديك.",
  },
  {
    q: "هل أستطيع تعديلها لاحقًا؟",
    a: "بالتأكيد. من حسابك تفتح لوحة تحكّم بسيطة، تضيف أو تزيل ما يُحجب في أي وقت، ويُطبَّق على أجهزتك فورًا. حمايتك تنمو مع احتياج بيتك.",
  },
  {
    q: "هل أحتاج خبرة تقنية؟",
    a: "أبدًا. كل شيء مصمّم لغير التقنيين، مع دليل مصوّر خطوة بخطوة لكل جهاز. وإن أردت، يتولّى فريقنا الإعداد نيابةً عنك — لن نتركك في منتصف الطريق.",
  },
  {
    q: "كيف تعمل الحماية؟ وهل تُبطئ الإنترنت؟",
    a: "تعمل على مستوى الشبكة نفسها: عند محاولة الوصول إلى ما اخترت حجبه، يُمنع قبل أن يُحمَّل أصلًا — دون تطبيقات ثقيلة ودون إبطاء. مجرّد إعداد بسيط مرة واحدة على كل جهاز، ويعمل على الهواتف والحواسيب والراوتر لحماية المنزل كله.",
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
