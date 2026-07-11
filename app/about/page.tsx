import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { ButtonLink } from "@/components/ui/button";
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  HeartHandshake,
  UserPlus,
  BookOpenText,
  TriangleAlert,
  Gift,
  SlidersHorizontal,
  Ban,
  Lock,
  Users,
  Check,
} from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "من نحن ورسالتنا",
  description:
    "قصة وقاية ورسالتها: حماية كل بيت من الإباحية والمحتوى الضار — ببساطة، ومجانًا، ودعوة لأن تكون سببًا في حماية غيرك.",
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* ── Intro ──────────────────────────────────── */}
        <section className="relative overflow-hidden bg-aurora">
          <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
          <div className="relative mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 px-4 py-1.5 text-sm font-bold text-brand-600 shadow-soft">
              <Sparkles className="size-4 text-teal-400" />
              قصّتنا ورسالتنا
            </span>
            <h1 className="mt-5 text-balance text-3xl font-extrabold leading-tight tracking-tight text-brand-800 sm:mt-6 sm:text-5xl">
              لأن حماية من نحبّ
              <span className="text-gradient"> لا تحتمل التأجيل</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-8 text-ink-600 sm:mt-6 sm:text-lg sm:leading-9">
              وقاية ليست شركةً تبيع لك منتجًا… إنها رسالة: أن نضع بين يدي كل بيتٍ
              حمايةً بسيطة ومجانية تقف بينه وبين ما يؤذيه — في زمنٍ صار فيه الأذى
              على بُعد لمسة من أبنائنا.
            </p>
          </div>
        </section>

        {/* ── The danger (text + visual) ─────────────── */}
        <EditorialSection
          eyebrow="الخطر الذي نواجهه"
          eyebrowIcon={<TriangleAlert className="size-4" />}
          eyebrowTone="amber"
          title="خطرٌ لا نراه… لكنه يرى أبناءنا"
          visual={<DangerVisual />}
        >
          <p>
            لم يعُد الأذى يحتاج أن يخرج أحدٌ من بيته ليبلغه. صار على بُعد لمسة
            واحدة: إعلانٌ عابر، مقطعٌ مقترَح، أو فضولُ طفلٍ لا يدري ما ينتظره خلف
            الشاشة. والخوارزميات لا تنام — تدفع بالمحتوى الضار إلى من هم أضعف من
            أن يقاوموه.
          </p>
          <p>
            والإباحية ليست «مجرّد صور». إنها تعيد تشكيل القلب والعقل شيئًا فشيئًا:
            تُدمن، وتُبلّد الإحساس، وتزرع القلق والخجل الصامت، وتُفسد نظرة المرء
            لنفسه ولأهله ولعلاقاته قبل الزواج وبعده. يبدأ الأمر بنظرة… وقد ينتهي
            بجرحٍ يمتدّ سنوات.
          </p>
          <p className="font-bold text-brand-700">
            نؤمن أن الوقاية خيرٌ من العلاج، وأن سدّ الباب قبل أن يُطرَق أرحمُ
            بكثير من محاولة إغلاقه بعد أن يدخل الخطر.
          </p>
        </EditorialSection>

        {/* ── Scripture: the command ─────────────────── */}
        <ScriptureBand
          quran
          variant="bold"
          source="سورة التحريم — ٦"
          text="يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا"
          note="أمرٌ إلهيٌّ صريح: أن نقي أنفسنا ومن نعول. ووقايةُ اليوم تبدأ من حيث يدخل الخطر — من الشاشة التي بين أيدينا."
        />

        {/* ── Our mission (visual + text) ────────────── */}
        <EditorialSection
          flip
          eyebrow="رسالتنا"
          eyebrowIcon={<HeartHandshake className="size-4" />}
          title="لماذا وُجدت وقاية"
          visual={<MissionVisual />}
        >
          <p>
            رأينا آباءً وأمهات يريدون حماية بيوتهم، لكنّ الطريق أمامهم كان إمّا
            معقّدًا تقنيًا، أو مكلفًا، أو بلا أثرٍ حقيقي. فقرّرنا أن نزيل كل ذلك،
            ونبني منصّةً تجعل الحماية في متناول كل يد.
          </p>
          <ul className="space-y-3 pt-1">
            {[
              { icon: ShieldCheck, t: "بسيطة لكل إنسان", d: "خطوات واضحة بلا مصطلحات — ومن يتعثّر نتولّى الإعداد عنه." },
              { icon: Gift, t: "مجانية للأبد", d: "حماية الأهل حقٌّ لا يُشترى. كل المزايا مجانية ١٠٠٪ بلا رسوم." },
              { icon: SlidersHorizontal, t: "بين يديك دائمًا", d: "أنت تقرّر ما يُحجب، وتعدّله متى شئت. حمايتك تشبه بيتك." },
            ].map((row) => (
              <li key={row.t} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <row.icon className="size-4" />
                </span>
                <span className="leading-7">
                  <span className="font-bold text-brand-800">{row.t}: </span>
                  <span className="text-ink-500">{row.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </EditorialSection>

        {/* ── Scripture: responsibility ──────────────── */}
        <ScriptureBand
          variant="soft"
          source="متفق عليه"
          text="كُلُّكُمْ رَاعٍ، وَكُلُّكُمْ مَسْؤُولٌ عَنْ رَعِيَّتِهِ"
          note="أن تحمي من تحت يدك ليست مِنّةً منك… بل أمانةٌ ستُسأل عنها. ونحن هنا لنعينك على أدائها."
        />

        {/* ── Help others (text + visual) ────────────── */}
        <EditorialSection
          eyebrow="الخير لا يقف عند بيتك"
          eyebrowIcon={<UserPlus className="size-4" />}
          eyebrowTone="mint"
          title="احمِ بيتك… ثم كن سببًا في حماية بيوت غيرك"
          visual={<ShareVisual />}
        >
          <p>
            كم من والدٍ لا يعرف كيف يحمي أبناءه؟ وكم من صديقٍ يصارع في صمت، أو
            قريبٍ يتمنّى لو يجد من يأخذ بيده؟ في وقاية، خيرُك لا يتوقّف عند عتبة
            دارك.
          </p>
          <p>
            من حسابك، تستطيع أن تجهّز الحماية لغيرك: اختر{" "}
            <span className="font-bold text-brand-700">«لشخص آخر»</span> أو{" "}
            <span className="font-bold text-brand-700">«لعائلة أخرى»</span>،
            وأنشئ لهم حمايتهم في دقائق، وتبقى على تواصلٍ لمساعدتهم متى احتاجوا.
          </p>
          <p className="font-bold text-brand-700">
            كل نظرةٍ مُنعت، وكل أذًى حُجب عن بيتٍ بسببك — أجرٌ قد يجري إليك وأنت
            نائم. اجعل حمايتك صدقةً تمتدّ إلى غيرك.
          </p>
        </EditorialSection>

        {/* ── Scripture: guiding to good ─────────────── */}
        <ScriptureBand
          variant="bold"
          source="رواه مسلم"
          text="مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ"
          note="حين تجهّز الحماية لبيتٍ آخر، أنت دالٌّ على خير… ولك مثل أجر كل من احتمى به."
        />

        {/* ── Final CTA ──────────────────────────────── */}
        <section className="px-4 py-12 sm:px-6 sm:py-20">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-4xl bg-brand-600 px-5 py-12 text-center shadow-lift sm:rounded-[2.5rem] sm:px-6 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-aurora opacity-40" aria-hidden />
            <div className="relative">
              <h2 className="text-balance text-2xl font-extrabold text-white sm:text-4xl">
                ابدأ اليوم — لبيتك، ولمن تحب
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-7 text-brand-100 sm:text-lg sm:leading-8">
                أقل من ٣ دقائق تفصلك عن حماية بيتك، وربما تكون بابًا لحماية بيتٍ
                آخر. مجانًا بالكامل.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <ButtonLink href="/start" size="lg" variant="secondary" className="group">
                  <ShieldCheck className="size-5" />
                  احمِ بيتي الآن
                  <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                </ButtonLink>
                <ButtonLink href="/start" size="lg" variant="white">
                  <UserPlus className="size-5" />
                  جهّز الحماية لغيري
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

/* ── Editorial section: title + rich text on one side, a visual on the other ── */
function EditorialSection({
  eyebrow,
  eyebrowIcon,
  eyebrowTone = "brand",
  title,
  visual,
  flip = false,
  children,
}: {
  eyebrow: string;
  eyebrowIcon: React.ReactNode;
  eyebrowTone?: "brand" | "mint" | "amber";
  title: string;
  visual: React.ReactNode;
  flip?: boolean;
  children: React.ReactNode;
}) {
  const toneCls =
    eyebrowTone === "amber"
      ? "bg-amber-100 text-amber-700"
      : eyebrowTone === "mint"
        ? "bg-mint-100 text-mint-700"
        : "bg-brand-50 text-brand-600";
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Text */}
        <Reveal className={flip ? "lg:order-2" : undefined}>
          <span
            className={"inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold " + toneCls}
          >
            {eyebrowIcon}
            {eyebrow}
          </span>
          <h2 className="mt-4 text-balance text-2xl font-extrabold leading-tight text-brand-800 sm:mt-5 sm:text-4xl">
            {title}
          </h2>
          <div className="mt-5 space-y-4 text-base leading-8 text-ink-600 sm:mt-6 sm:space-y-5 sm:text-lg sm:leading-9">
            {children}
          </div>
        </Reveal>

        {/* Visual */}
        <Reveal delay={120} className={flip ? "lg:order-1" : undefined}>
          {visual}
        </Reveal>
      </div>
    </section>
  );
}

/* ── Scripture pull-quote band ────────────────────── */
function ScriptureBand({
  text,
  source,
  note,
  quran = false,
  variant = "bold",
}: {
  text: string;
  source: string;
  note: string;
  quran?: boolean;
  variant?: "bold" | "soft";
}) {
  const bold = variant === "bold";
  return (
    <section className={bold ? "bg-surface-muted py-12 sm:py-16" : "py-12 sm:py-16"}>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal>
          <figure
            className={
              "relative overflow-hidden rounded-4xl p-6 text-center shadow-card sm:p-12 " +
              (bold
                ? "bg-linear-to-br from-brand-600 to-teal-600 text-white"
                : "border border-teal-100 bg-white")
            }
          >
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-10" aria-hidden />
            <div className="relative">
              <BookOpenText
                className={"mx-auto size-8 " + (bold ? "text-mint-200" : "text-teal-400")}
              />
              <blockquote
                className={
                  "mt-5 text-balance text-xl font-extrabold leading-loose sm:text-3xl " +
                  (bold ? "text-white" : "text-brand-800")
                }
              >
                {quran ? `﴿ ${text} ﴾` : `«${text}»`}
              </blockquote>
              <figcaption
                className={
                  "mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold " +
                  (bold ? "bg-white/15 text-mint-100" : "bg-teal-50 text-teal-700")
                }
              >
                {source}
              </figcaption>
              <p
                className={
                  "mx-auto mt-6 max-w-xl text-pretty text-base leading-8 " +
                  (bold ? "text-brand-50" : "text-ink-500")
                }
              >
                {note}
              </p>
            </div>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Visuals (illustrative panels) ────────────────── */

function VisualFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
      <div className="pointer-events-none absolute size-72 rounded-full bg-linear-to-br from-mint-300/35 via-teal-300/20 to-transparent blur-2xl" />
      {children}
    </div>
  );
}

function DangerVisual() {
  return (
    <VisualFrame>
      {/* pulse rings */}
      <div className="absolute size-56 rounded-full bg-amber-300/20 animate-pulse-ring" />
      {/* phone showing a blocked screen */}
      <div className="relative animate-float">
        <div className="w-56 rotate-[4deg] rounded-[2.5rem] bg-linear-to-br from-brand-900 to-brand-950 p-2.5 shadow-lift">
          <div className="overflow-hidden rounded-4xl bg-white">
            <div className="mx-auto h-5 w-24 rounded-b-2xl bg-brand-900" />
            <div className="flex flex-col items-center px-6 pb-8 pt-6 text-center">
              <span className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-amber-400 to-red-400 text-white shadow-card">
                <ShieldAlert className="size-10" />
              </span>
              <p className="mt-4 text-lg font-extrabold text-brand-800">
                تم حجب محتوى ضار
              </p>
              <p className="mt-1 text-xs text-ink-400">
                لأن أهلك يستحقّون بيتًا طاهرًا
              </p>
              {/* blurred content bars */}
              <div className="mt-5 w-full space-y-2">
                {[0.9, 0.7, 0.8].map((w, i) => (
                  <div
                    key={i}
                    className="h-3 rounded-full bg-ink-100 blur-[1px]"
                    style={{ width: `${w * 100}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* floating "blocked" chips */}
      {[
        { label: "إباحية", cls: "top-6 -right-2" },
        { label: "محتوى ضار", cls: "bottom-16 -left-3" },
      ].map((c) => (
        <span
          key={c.label}
          className={`absolute ${c.cls} inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-white/95 px-3 py-1.5 text-xs font-bold text-red-500 shadow-card backdrop-blur`}
        >
          <Ban className="size-3.5" />
          {c.label}
        </span>
      ))}
    </VisualFrame>
  );
}

function MissionVisual() {
  return (
    <VisualFrame>
      <div className="absolute size-52 rounded-full bg-mint-300/25 animate-pulse-ring" />
      <div
        className="absolute size-52 rounded-full bg-teal-400/20 animate-pulse-ring"
        style={{ animationDelay: "1.2s" }}
      />
      {/* medallion */}
      <div className="relative z-10 flex size-40 flex-col items-center justify-center rounded-4xl bg-linear-to-br from-brand-500 via-teal-500 to-mint-400 text-white shadow-glow animate-float">
        <ShieldCheck className="size-16" />
        <span className="mt-1 text-sm font-extrabold">حماية بيتك</span>
      </div>
      {/* orbiting value chips */}
      {[
        { icon: Gift, label: "مجاني", cls: "top-4 right-2" },
        { icon: SlidersHorizontal, label: "بين يديك", cls: "bottom-10 -left-2" },
        { icon: Lock, label: "خصوصية", cls: "bottom-4 right-8" },
      ].map((c) => (
        <span
          key={c.label}
          className={`absolute ${c.cls} inline-flex items-center gap-1.5 rounded-full border border-mint-100 bg-white/95 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-card backdrop-blur`}
        >
          <c.icon className="size-3.5 text-teal-500" />
          {c.label}
        </span>
      ))}
    </VisualFrame>
  );
}

function ShareVisual() {
  const satellites = [
    { label: "عائلتك", cls: "top-2 right-6" },
    { label: "صديقك", cls: "top-1/2 -left-2 -translate-y-1/2" },
    { label: "عائلة أخرى", cls: "bottom-2 right-10" },
  ];
  return (
    <VisualFrame>
      <div className="absolute size-60 rounded-full bg-mint-300/20 animate-pulse-ring" />
      {/* central: you */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex size-24 items-center justify-center rounded-3xl bg-linear-to-br from-brand-500 to-teal-400 text-white shadow-glow">
          <ShieldCheck className="size-12" />
        </div>
        <span className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-brand-700 shadow-soft">
          أنت
        </span>
      </div>
      {/* satellites (people you protect) */}
      {satellites.map((s) => (
        <div
          key={s.label}
          className={`absolute ${s.cls} flex flex-col items-center`}
        >
          <span className="relative flex size-12 items-center justify-center rounded-2xl bg-white text-teal-600 shadow-card">
            <Users className="size-6" />
            <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-mint-500 text-white">
              <Check className="size-3" strokeWidth={3} />
            </span>
          </span>
          <span className="mt-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 shadow-soft backdrop-blur">
            {s.label}
          </span>
        </div>
      ))}
      {/* charity ribbon */}
      <span className="absolute -bottom-1 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-linear-to-l from-mint-400 to-teal-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-card">
        <HeartHandshake className="size-3.5" />
        صدقةٌ تمتدّ
      </span>
    </VisualFrame>
  );
}
