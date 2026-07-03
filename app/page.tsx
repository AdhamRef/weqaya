import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { Faq } from "@/components/landing/faq";
import { Reveal } from "@/components/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { BLOCK_LABELS } from "@/lib/types";
import {
  ArrowLeft,
  MessagesSquare,
  Sparkles,
  Compass,
  BadgeCheck,
  HeartHandshake,
  Eye,
  Feather,
  Headset,
} from "lucide-react";

const STEPS = [
  {
    icon: MessagesSquare,
    title: "أجب عن أسئلة بسيطة",
    text: "خمسة أسئلة قصيرة تساعدنا على فهم من تحمي وما يهمك. لا مصطلحات تقنية.",
  },
  {
    icon: Sparkles,
    title: "احصل على توصية ذكية",
    text: "نحلل إجاباتك ونوصيك بالحل الأمثل — مع شرح واضح لسبب اختياره لك بالذات.",
  },
  {
    icon: Compass,
    title: "فعّلها بإرشادنا",
    text: "دليل مصوّر بسيط لكل جهاز، خطوة بخطوة. أو اطلب المساعدة ونتولّى الأمر عنك.",
  },
  {
    icon: BadgeCheck,
    title: "تأكد أنك محمي",
    text: "نتحقق من أن الحماية تعمل فعلًا، ونبقى معك بعد ذلك كرفيق دائم.",
  },
];

const PROTECT = [
  { key: "pornography", icon: "ShieldOff" },
  { key: "malware", icon: "Bug" },
  { key: "violence", icon: "Swords" },
  { key: "gambling", icon: "Dice5" },
  { key: "social", icon: "MessageCircle" },
  { key: "gaming", icon: "Gamepad2" },
  { key: "streaming", icon: "Clapperboard" },
] as const;

const PILLARS = [
  {
    icon: Feather,
    title: "بساطة قبل كل شيء",
    text: "أزلنا كل تعقيد بينك وبين الحماية. كل خطوة مصممة لتقليل القلق وزيادة الثقة.",
  },
  {
    icon: Eye,
    title: "شفافية كاملة",
    text: "نشرح لك دائمًا لماذا نوصي بحل معيّن، ونقارن البدائل بصدق. أنت من يقرر.",
  },
  {
    icon: HeartHandshake,
    title: "خصوصية محترمة",
    text: "نوصي بحلول تحترم خصوصيتك ولا تتاجر ببياناتك. حمايتك لك وحدك.",
  },
  {
    icon: Headset,
    title: "دعم بشري حقيقي",
    text: "إن تعثّرت في أي خطوة، هناك إنسان مستعد لإكمال الإعداد نيابةً عنك.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />

        {/* ── How it works ───────────────────────────── */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <SectionHeading
            eyebrow="رحلتك معنا"
            title="من الحيرة إلى الحماية في أربع خطوات"
            subtitle="صممنا الرحلة لتكون بسيطة كطلب وجبة عبر الإنترنت — بلا بحث ولا قلق."
          />
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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
        <section id="protect" className="scroll-mt-20 bg-surface-muted py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="حماية شاملة"
              title="نحجب ما يؤذيك، ونترك ما ينفعك"
              subtitle="اختر ما تريد حجبه، وسنوصيك بالحل الأقوى في تلك الفئات تحديدًا."
            />
            <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {PROTECT.map((item, i) => (
                <Reveal key={item.key} delay={i * 60}>
                  <div className="group flex h-full flex-col items-center rounded-3xl border border-border bg-white p-7 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-mint-200 hover:shadow-card">
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-mint-50 to-teal-50 text-teal-500 transition-transform duration-300 group-hover:scale-110">
                      <Icon name={item.icon} className="size-8" />
                    </div>
                    <h3 className="mt-5 font-bold text-brand-800">
                      {BLOCK_LABELS[item.key]}
                    </h3>
                  </div>
                </Reveal>
              ))}
              <Reveal delay={PROTECT.length * 60}>
                <a
                  href="/start"
                  className="flex h-full min-h-40 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-7 text-center transition-colors hover:border-brand-300 hover:bg-brand-50"
                >
                  <span className="font-bold text-brand-600">…وأكثر</span>
                  <span className="mt-1 text-sm text-ink-500">اكتشف حلّك الآن</span>
                </a>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── Why trust us ───────────────────────────── */}
        <section id="trust" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <SectionHeading
            eyebrow="لماذا وقاية"
            title="لأن حماية عائلتك تستحق منصة تفهمك"
            subtitle="لسنا مجرد أرقام DNS — نحن رفيقك في كل خطوة نحو بيت رقمي آمن."
          />
          <div className="mt-16 grid gap-6 md:grid-cols-2">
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
        <section id="faq" className="scroll-mt-20 bg-surface-muted py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="أسئلة يطرحها الجميع"
              title="كل ما تريد معرفته قبل أن تبدأ"
              subtitle="وإن بقي لديك سؤال، نحن هنا لمساعدتك في أي وقت."
            />
            <div className="mt-14">
              <Faq />
            </div>
          </div>
        </section>

        {/* ── Final CTA ──────────────────────────────── */}
        <section className="px-4 py-20 sm:px-6">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-brand-600 px-6 py-16 text-center shadow-lift sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-aurora opacity-40" aria-hidden />
            <div className="relative">
              <h2 className="text-balance text-3xl font-extrabold text-white sm:text-4xl">
                عائلتك تستحق إنترنتًا آمنًا. لنبدأ الآن.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-lg leading-8 text-brand-100">
                أقل من ثلاث دقائق تفصلك عن راحة البال. مجاني، بسيط، ومصمّم لك.
              </p>
              <div className="mt-9 flex justify-center">
                <ButtonLink href="/start" size="lg" variant="secondary" className="group">
                  ابدأ حماية عائلتي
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
