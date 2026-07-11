import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { Faq } from "@/components/landing/faq";
import { Reveal } from "@/components/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { JsonLd } from "@/components/seo/json-ld";
import { FAQS } from "@/lib/faq-data";
import { graph, faqSchema } from "@/lib/seo";
import { BLOCK_LABELS } from "@/lib/types";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};
import {
  ArrowLeft,
  MessagesSquare,
  Sparkles,
  Compass,
  SlidersHorizontal,
  HeartHandshake,
  Settings2,
  Gift,
  Shield,
  ShieldCheck,
} from "lucide-react";

const STEPS = [
  {
    icon: MessagesSquare,
    title: "أخبرنا بمن تحمي وما يقلقك",
    text: "أسئلة بسيطة عن أجهزتك ومن في بيتك وما تخشى أن يصله. بلا مصطلحات تقنية.",
  },
  {
    icon: Sparkles,
    title: "نبني لك حمايتك فورًا",
    text: "ننشئ حماية مخصّصة تحجب ما اخترته بالضبط — جاهزة في ثوانٍ، لا انتظار.",
  },
  {
    icon: Compass,
    title: "فعّله على كل جهاز",
    text: "دليل مصوّر بسيط خطوة بخطوة لكل جهاز. أو دع فريقنا يفعّله لك.",
  },
  {
    icon: Settings2,
    title: "تحكّم وعدّل حمايتك دائمًا",
    text: "أضِف أو أزِل ما يُحجب من حسابك في أي وقت — ويُطبَّق على أجهزتك فورًا.",
  },
];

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

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "حماية مخصصة حسب إحتياجك",
    text: "أنت تحدّد كل ما يُحجب: فئات كاملة، تطبيقات بعينها، أو مواقع محددة. لا قوالب جاهزة — حماية تناسب أهلك تمامًا.",
  },
  {
    icon: Settings2,
    title: "تعدّله متى شئت",
    text: "لوحة تحكّم بسيطة تغيّر منها حمايتك في ثوانٍ، وتُطبَّق على كل الأجهزة فورًا. حمايتك تبقى دائمًا بين يديك.",
  },
  {
    icon: Gift,
    title: "مجاني بالكامل، للأبد",
    text: "حماية أهلك لا تُشترى. كل المزايا مجانية ١٠٠٪ — بلا رسوم خفية، ولا إعلانات، ولا بيع لبياناتك، ولا بطاقة بنكية. نتحمّل نحن تكلفة التشغيل احتسابًا لحماية البيوت.",
  },
  {
    icon: HeartHandshake,
    title: "أمانة نصونها",
    text: "لا نبيع بياناتك ولا نتاجر بخصوصيتك. حمايتك وبياناتك أمانة عندنا، لك وحدك.",
  },
];

export default function Home() {
  return (
    <>
      <JsonLd data={graph(faqSchema(FAQS))} />
      <SiteHeader />
      <main>
        <Hero />

        {/* ── How it works ───────────────────────────── */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:py-20 sm:px-6">
          <SectionHeading
            eyebrow="رحلتك معنا"
            title="من القلق إلى الطمأنينة في ٤ خطوات"
            subtitle="بسيطة، وواضحة، وبلا تعقيد — لتبدأ حماية من تحب اليوم، دون خبرة تقنية."
          />
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 90}>
                <div className="group relative h-full rounded-3xl border border-border bg-white p-7 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
                  <span className="absolute left-6 top-6 font-latin text-5xl font-extrabold text-ink-100 transition-colors group-hover:text-mint-100">
                    {i + 1}
                  </span>
                  <div className="relative flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                    <step.icon className="size-7" />
                  </div>
                  <h3 className="mt-6 text-xl font-extrabold text-brand-800">
                    {step.title}
                  </h3>
                  <p className="mt-2 leading-7 text-ink-500">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── What we block ──────────────────────────── */}
        <section id="protect" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="تحكّم كامل"
              title="احجب ما يؤذي القلب والبيت"
              subtitle="من الإباحية والمحتوى الضار، إلى التطبيقات والمواقع التي تقلقك — أنت تختار، ونحن نحجب. والقائمة كلها بيدك، تعدّلها متى شئت."
            />
            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {PROTECT.map((item, i) => (
                <Reveal key={item.label} delay={i * 60}>
                  <div className="group flex h-full flex-col items-center rounded-3xl border border-border bg-white p-7 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-mint-200 hover:shadow-card">
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-mint-50 to-teal-50 text-teal-500 transition-transform duration-300 group-hover:scale-110">
                      <Icon name={item.icon} className="size-8" />
                    </div>
                    <h3 className="mt-5 font-bold text-brand-800">{item.label}</h3>
                  </div>
                </Reveal>
              ))}
              <Reveal delay={PROTECT.length * 60}>
                <a
                  href="/start"
                  className="flex h-full min-h-40 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-7 text-center transition-colors hover:border-brand-300 hover:bg-brand-50"
                >
                  <span className="font-bold text-brand-600">وأنت تختار الباقي</span>
                  <span className="mt-1 text-sm text-ink-500">ابدأ حمايتك الآن</span>
                </a>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── Why trust us ───────────────────────────── */}
        <section id="trust" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:py-20 sm:px-6">
          <SectionHeading
            eyebrow="لماذا وقاية"
            title="لسنا خدمة… نحن حارسك الأمين"
            subtitle="نقف بينك وبين الخطر، بحماية تصنعها أنت وتملكها وتعدّلها متى شئت — ومجانية للأبد."
          />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {PILLARS.map((pillar, i) => (
              <Reveal key={pillar.title} delay={i * 80}>
                <div className="flex h-full items-start gap-5 rounded-3xl border border-border bg-white p-8 shadow-soft transition-all duration-300 hover:shadow-card">
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-teal-400 text-white shadow-soft">
                    <pillar.icon className="size-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-brand-800">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 leading-7 text-ink-500">{pillar.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── FAQ ────────────────────────────────────── */}
        <section id="faq" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="أسئلة يطرحها الجميع"
              title="كل ما تريد معرفته قبل أن تبدأ"
              subtitle="وإن بقي لديك سؤال، نحن هنا لمساعدتك في أي وقت."
            />
            <div className="mt-10 sm:mt-12">
              <Faq />
            </div>
          </div>
        </section>

        {/* ── Final CTA ──────────────────────────────── */}
        <section className="px-4 py-16 sm:px-6">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-brand-600 px-6 py-16 text-center shadow-lift sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-aurora opacity-40" aria-hidden />
            <div className="relative">
              <p className="font-latin text-sm font-bold uppercase tracking-widest text-mint-200">
                سورة التحريم
              </p>
              <h2 className="mt-3 text-balance text-3xl font-extrabold leading-snug text-white sm:text-4xl">
                ﴿ يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا ﴾
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-pretty text-lg leading-8 text-brand-100">
                حمايةُ من تحبّ أمانةٌ في عنقك. ابدأ اليوم في أقل من ٣ دقائق، ومجانًا
                بالكامل لأن بيتًا طاهرًا وقلوبًا مطمئنّة يستحقّان كل جهد.
              </p>
              <div className="mt-9 flex justify-center">
                <ButtonLink href="/start" size="lg" variant="secondary" className="group bg-white text-brand-700 hover:bg-mint-500 hover:text-white">
                 ابدأ الحماية الآن
                  <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-4 py-1.5 text-sm font-bold text-mint-700">
        {eyebrow}
      </span>
      <h2 className="mt-5 text-balance text-3xl font-extrabold leading-tight tracking-tight text-brand-800 sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-pretty text-lg leading-8 text-ink-500">{subtitle}</p>
    </Reveal>
  );
}
