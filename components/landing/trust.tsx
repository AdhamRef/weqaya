import { Check, EyeOff } from "lucide-react";
import { Reveal } from "@/components/reveal";

/** Said plainly, as the privacy policy says it (app/privacy/page.tsx). Change them together. */
const SEE = ["هل الحماية تعمل، ومتى كان آخر نشاط", "عدد مرات الحجب، بلا أسماء", "نوع الجهاز، لنساعدك لو تعطّل شيء"];
const NEVER = ["أسماء المواقع التي فُتحت أو حُجبت", "ما كُتب أو شوهد في أي صفحة", "الصور والرسائل وكلمات المرور"];

export function Trust() {
  return (
    <section id="trust" className="scroll-mt-16 bg-surface-muted py-20 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <Reveal>
            <h2 className="text-balance text-4xl font-extrabold leading-snug text-brand-800 sm:text-[3.375rem] sm:leading-snug">
              لا يدفع أحد ثمن حماية أهله
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-pretty text-lg leading-9 text-ink-700">
              وقاية مجاني كله، ونتحمّل نحن تكلفته احتسابًا للأجر. لا إعلانات، ولا بطاقة بنكية، ولا نبيع بياناتك.
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-10 overflow-hidden rounded-4xl shadow-card sm:mt-14">
          <div className="grid md:grid-cols-2">
            <div className="bg-white p-7 sm:p-12">
              <h3 className="text-2xl font-extrabold text-brand-800">ما يظهر في حسابك</h3>
              <ul className="mt-6 space-y-5">
                {SEE.map((t) => (
                  <li key={t} className="flex gap-4 text-lg leading-8 text-ink-700">
                    <Check className="mt-1 size-6 shrink-0 text-mint-600" strokeWidth={2.25} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-brand-800 p-7 text-white sm:p-12">
              <h3 className="text-2xl font-extrabold">ما لا يظهر لأحد، حتى لولي الأمر</h3>
              <ul className="mt-6 space-y-5">
                {NEVER.map((t) => (
                  <li key={t} className="flex gap-4 text-lg leading-8 text-brand-100">
                    <EyeOff className="mt-1 size-6 shrink-0 text-mint-300" strokeWidth={1.75} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
        <p className="mt-5 max-w-3xl text-pretty leading-8 text-ink-600">
          ليعمل الحجب، تذهب أسماء المواقع فقط إلى مزوّد الحجب NextDNS، ثم تُحذف بعد ٩٠ يومًا.{" "}
          <a href="/privacy" className="font-bold text-teal-700 underline decoration-1 underline-offset-4 hover:text-teal-800">
            اقرأ سياسة الخصوصية
          </a>
        </p>
      </div>
    </section>
  );
}
