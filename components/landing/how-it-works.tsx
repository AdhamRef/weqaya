import {
  MessagesSquare,
  Sparkles,
  Compass,
  Settings2,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { MediaFrame } from "@/components/landing/media-frame";
import { cn } from "@/lib/utils";

type Step = {
  icon: LucideIcon;
  title: string;
  text: string;
  time: string;
  src: string;
  alt: string;
  hint: string;
};

const STEPS: Step[] = [
  {
    icon: MessagesSquare,
    title: "أخبرنا بمن تحمي وما يقلقك",
    text: "أسئلة بسيطة عن أجهزتك ومن في بيتك وما تخشى أن يصله. بلا مصطلحات تقنية.",
    time: "دقيقة واحدة",
    src: "/steps/step-1.webp",
    alt: "أسئلة وقاية البسيطة لتحديد ما تريد حجبه",
    hint: "لقطة شاشة من صفحة الأسئلة: خيارات «من تحمي؟» وبطاقات الفئات مُختارة",
  },
  {
    icon: Sparkles,
    title: "نبني لك حمايتك فورًا",
    text: "ننشئ حماية مخصّصة تحجب ما اخترته بالضبط — جاهزة في ثوانٍ، لا انتظار.",
    time: "ثوانٍ",
    src: "/steps/step-2.webp",
    alt: "وقاية تنشئ حمايتك المخصصة في ثوانٍ",
    hint: "لقطة شاشة من شاشة التفعيل: شريط التقدّم وعلامة «تم إنشاء حمايتك»",
  },
  {
    icon: Compass,
    title: "فعّله على كل جهاز",
    text: "دليل مصوّر بسيط خطوة بخطوة لكل جهاز. أو دع فريقنا يفعّله لك.",
    time: "٣ دقائق للجهاز",
    src: "/steps/step-3.webp",
    alt: "دليل التفعيل المصوّر لكل جهاز",
    hint: "لقطة من دليل التفعيل: أيقونات آيفون/أندرويد/ويندوز/راوتر مع خطوة مصوّرة",
  },
  {
    icon: Settings2,
    title: "تحكّم وعدّل حمايتك دائمًا",
    text: "أضِف أو أزِل ما يُحجب من حسابك في أي وقت — ويُطبَّق على أجهزتك فورًا.",
    time: "في أي وقت",
    src: "/steps/step-4.webp",
    alt: "لوحة التحكّم لتعديل ما يُحجب في أي وقت",
    hint: "لقطة من لوحة التحكّم: مفاتيح تشغيل الفئات وقائمة المواقع المحجوبة",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how"
      className="relative scroll-mt-20 overflow-hidden px-4 py-12 sm:px-6 sm:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-linear-to-b from-mint-50/60 to-transparent"
      />
      <div className="relative mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="رحلتك معنا"
          title="من القلق إلى الطمأنينة في ٤ خطوات"
          subtitle="بسيطة، وواضحة، وبلا تعقيد — لتبدأ حماية من تحب اليوم، دون خبرة تقنية."
        />

        <div className="relative mt-10 sm:mt-16">
          {/* Timeline rail */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-6 w-px bg-linear-to-b from-transparent via-mint-200 to-transparent lg:right-1/2"
          />

          <div className="space-y-10 sm:space-y-16">
            {STEPS.map((step, i) => (
              <StepRow key={step.title} step={step} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StepRow({ step, index }: { step: Step; index: number }) {
  const flipped = index % 2 === 1;

  return (
    <Reveal>
      <div className="relative grid items-center gap-5 pr-16 lg:grid-cols-[1fr_auto_1fr] lg:gap-12 lg:pr-0">
        {/* Rail node */}
        <div className="absolute right-0 top-1 lg:static lg:col-start-2 lg:row-start-1">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-teal-400 font-latin text-lg font-extrabold text-white shadow-glow lg:size-14 lg:text-xl">
            {index + 1}
          </span>
        </div>

        {/* Copy — always right-aligned; ragged-left reads wrong in Arabic. */}
        <div
          className={cn("lg:row-start-1", flipped ? "lg:col-start-3" : "lg:col-start-1")}
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
            <step.icon className="size-3.5" />
            <span className="inline-flex items-center gap-1.5 text-ink-500">
              <Clock className="size-3" />
              {step.time}
            </span>
          </span>
          <h3 className="mt-3 text-lg font-extrabold text-brand-800 sm:text-2xl">
            {step.title}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-ink-500 sm:text-base sm:leading-8">
            {step.text}
          </p>
        </div>

        {/* Visual */}
        <div
          className={cn(
            "lg:row-start-1",
            flipped ? "lg:col-start-1" : "lg:col-start-3",
          )}
        >
          <div className="group relative rounded-3xl bg-linear-to-br from-white to-brand-50/60 p-2 shadow-card ring-1 ring-ink-100 transition-transform duration-500 hover:-translate-y-1">
            {/* Browser chrome */}
            <div className="flex items-center gap-1.5 px-2 pb-2 pt-1">
              <span className="size-2 rounded-full bg-ink-200" />
              <span className="size-2 rounded-full bg-ink-200" />
              <span className="size-2 rounded-full bg-mint-300" />
            </div>
            <MediaFrame
              src={step.src}
              alt={step.alt}
              hint={step.hint}
              ratio="aspect-16/10"
              className="rounded-2xl ring-1 ring-ink-100"
              imgClassName="transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        </div>
      </div>
    </Reveal>
  );
}
