import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Reveal } from "@/components/reveal";
import { FinalCta } from "@/components/landing/final-cta";
import { PageHero } from "@/components/scene/page-hero";
import { NightRoom, SleepingHouse } from "@/components/scene/rooms";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "من نحن ورسالتنا",
  description:
    "قصة وقاية ورسالته: حماية كل بيت من الإباحية والمحتوى الضار، ببساطة ومجانًا، ودعوة لأن تكون سببًا في حماية غيرك.",
};

const PROMISES = [
  { title: "بسيط لكل إنسان", text: "خطوات واضحة بالصور، بلا مصطلحات. ومن يتعثّر نكمل معه التركيب بأنفسنا." },
  { title: "مجاني لكل بيت", text: "حماية الأهل حق لا يُشترى. لا اشتراك، ولا إعلانات، ولا بيع لبياناتك." },
  { title: "يحمي ولا يتجسّس", text: "يغلق الباب على الأذى، ولا يُري أحدًا أسماء ما فُتح أو حُجب، لأن البيت يقوم على الثقة." },
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader night />
      <main>
        <PageHero title="لأن من نحبهم لا ينتظرون" lead="وقاية ليس شركة تبيع لك منتجًا. إنه رسالة: أن يكون في كل بيت باب يُغلق في وجه الأذى، بسهولة، وبلا مقابل." />

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <h2 className="text-balance text-4xl font-extrabold leading-snug text-brand-800 sm:text-5xl sm:leading-snug">بدأنا من غرفة مظلمة وشاشة مضيئة</h2>
            <div className="mt-6 space-y-5 text-pretty text-lg leading-9 text-ink-700">
              <p>لم يعد الأذى يحتاج أن يخرج أحد من بيته ليبلغه. إعلان عابر، أو مقطع مقترح، أو فضول طفل لا يدري ما ينتظره خلف الشاشة.</p>
              <p>رأينا آباء وأمهات يخافون على أولادهم ولا يعرفون من أين يبدؤون. ورأينا شبابًا يتوبون كل ليلة، ثم يعودون لأن الباب ما زال مفتوحًا.</p>
              <p className="font-bold text-brand-800">فقلنا: نغلق الباب معهم.</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <NightRoom />
          </Reveal>
        </section>

        <section className="bg-mint-50 px-5 py-20 text-center sm:px-6 sm:py-28">
          <Reveal className="mx-auto max-w-3xl">
            <blockquote className="text-balance text-3xl font-extrabold leading-relaxed text-brand-800 sm:text-5xl sm:leading-relaxed">«كُلُّكُمْ رَاعٍ، وَكُلُّكُمْ مَسْؤُولٌ عَنْ رَعِيَّتِهِ»</blockquote>
            <p className="mt-4 font-bold text-teal-700">متفق عليه</p>
            <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-9 text-ink-700">أولادك أمانة، ونفسك أمانة. ونحن هنا لنعينك على حفظهما.</p>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <h2 className="text-4xl font-extrabold leading-snug text-brand-800 sm:text-5xl sm:leading-snug">ثلاثة وعود لبيتك</h2>
          </Reveal>
          <dl className="mt-8 divide-y divide-ink-200 sm:mt-12">
            {PROMISES.map((p) => (
              <Reveal key={p.title} className="grid gap-x-16 gap-y-2 py-8 md:grid-cols-[2fr_3fr] md:items-baseline sm:py-10">
                <dt className="text-2xl font-extrabold leading-normal text-teal-700 sm:text-3xl sm:leading-normal">{p.title}</dt>
                <dd className="max-w-2xl text-pretty text-lg leading-9 text-ink-700">{p.text}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        <section className="bg-linear-to-b from-brand-950 to-teal-800 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-16">
            <Reveal className="lg:order-2">
              <h2 className="text-balance text-4xl font-extrabold leading-snug sm:text-5xl sm:leading-snug">احمِ بيتك، ثم كن سببًا في بيت آخر</h2>
              <p className="mt-5 text-pretty text-lg leading-9 text-brand-100">كم من أب لا يعرف كيف يحمي أبناءه، وكم من صديق يقاوم في صمت. أرسل لهم وقاية، أو ساعدهم على تركيبه، وابقَ قريبًا منهم.</p>
              <p className="mt-6 text-xl font-extrabold leading-9 text-mint-200">«مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ»</p>
              <p className="mt-1 text-[0.9375rem] font-bold text-brand-200">رواه مسلم</p>
              <ButtonLink href="/volunteer" size="lg" variant="mint" className="mt-8">
                تطوّع معنا
              </ButtonLink>
            </Reveal>
            <Reveal delay={120}>
              <SleepingHouse />
            </Reveal>
          </div>
        </section>

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
