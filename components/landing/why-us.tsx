import {
  Gift,
  HeartHandshake,
  Settings2,
  ShieldCheck,
  Check,
  CreditCard,
  EyeOff,
  Megaphone,
} from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { MediaFrame } from "@/components/landing/media-frame";

const NEVER = [
  { icon: CreditCard, label: "بلا بطاقة بنكية" },
  { icon: Megaphone, label: "بلا إعلانات" },
  { icon: EyeOff, label: "بلا بيع لبياناتك" },
];

export function WhyUs() {
  return (
    <section id="trust" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-20">
      <SectionHeading
        eyebrow="لماذا وقاية"
        title="لسنا خدمة… نحن حارسك الأمين"
        subtitle="نقف بينك وبين الخطر، بحماية تصنعها أنت وتملكها وتعدّلها متى شئت — ومجانية للأبد."
      />

      <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-6 lg:grid-cols-3">
        {/* ── Free forever — the tall anchor card ── */}
        <Reveal className="lg:row-span-2">
          <div className="relative flex h-full flex-col overflow-hidden rounded-4xl bg-brand-600 p-6 shadow-lift sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-aurora opacity-40"
            />
            <div className="relative flex h-full flex-col">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15 text-mint-200 backdrop-blur sm:size-14">
                <Gift className="size-6 sm:size-7" />
              </span>
              <h3 className="mt-5 text-xl font-extrabold text-white sm:text-2xl">
                مجاني بالكامل، للأبد
              </h3>
              <p className="mt-2 text-sm leading-7 text-brand-100 sm:text-base sm:leading-8">
                حماية أهلك لا تُشترى. كل المزايا مجانية ١٠٠٪ — نتحمّل نحن تكلفة
                التشغيل احتسابًا لحماية البيوت.
              </p>

              <ul className="mt-6 space-y-2.5">
                {NEVER.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-2.5 text-sm font-bold text-white backdrop-blur"
                  >
                    <Icon className="size-4 shrink-0 text-mint-200" />
                    {label}
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-8">
                <div className="text-6xl font-extrabold leading-none text-white/95 sm:text-7xl">
                  ١٠٠٪
                </div>
                <p className="mt-2 text-sm font-bold text-mint-200">
                  اليوم، وبعد سنوات — لا رسوم ولا اشتراك.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── Custom protection — wide card with art ── */}
        <Reveal className="lg:col-span-2">
          <div className="grid h-full overflow-hidden rounded-4xl border border-border bg-white shadow-soft transition-shadow duration-300 hover:shadow-card sm:grid-cols-2">
            <div className="order-2 p-6 sm:order-1 sm:p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-teal-400 text-white shadow-soft sm:size-14">
                <ShieldCheck className="size-6 sm:size-7" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-brand-800 sm:mt-5 sm:text-xl">
                حماية مخصصة حسب احتياجك
              </h3>
              <p className="mt-2 text-sm leading-7 text-ink-500 sm:leading-8">
                أنت تحدّد كل ما يُحجب: فئات كاملة، تطبيقات بعينها، أو مواقع
                محددة. لا قوالب جاهزة — حماية تناسب أهلك تمامًا.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {["فئات كاملة", "تطبيقات بعينها", "مواقع تكتبها أنت"].map((chip) => (
                  <li
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-3 py-1 text-xs font-bold text-mint-700"
                  >
                    <Check className="size-3" strokeWidth={3} />
                    {chip}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative order-1 min-h-56 sm:order-2">
              <MediaFrame
                src="/img2.webp"
                alt="عائلة مطمئنّة وطفلها يتصفّح هاتفه بأمان"
                hint="عائلة مطمئنّة والطفل يتصفّح بأمان — دفء البيت والوالدان في الخلفية"
                ratio="absolute inset-0"
              />
            </div>
          </div>
        </Reveal>

        {/* ── Edit anytime ── */}
        <Reveal delay={80}>
          <div className="h-full rounded-4xl border border-border bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-soft sm:size-14">
              <Settings2 className="size-6 sm:size-7" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-brand-800 sm:mt-5 sm:text-xl">
              تعدّله متى شئت
            </h3>
            <p className="mt-2 text-sm leading-7 text-ink-500 sm:leading-8">
              لوحة تحكّم بسيطة تغيّر منها حمايتك في ثوانٍ، وتُطبَّق على كل
              الأجهزة فورًا. حمايتك تبقى دائمًا بين يديك.
            </p>
          </div>
        </Reveal>

        {/* ── Trust ── */}
        <Reveal delay={160}>
          <div className="h-full rounded-4xl border border-border bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-brand-700 text-white shadow-soft sm:size-14">
              <HeartHandshake className="size-6 sm:size-7" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-brand-800 sm:mt-5 sm:text-xl">
              أمانة نصونها
            </h3>
            <p className="mt-2 text-sm leading-7 text-ink-500 sm:leading-8">
              لا نبيع بياناتك ولا نتاجر بخصوصيتك. حمايتك وبياناتك أمانة عندنا،
              لك وحدك.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
