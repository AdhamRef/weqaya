import { Reveal } from "@/components/reveal";
import { GetApp } from "@/components/landing/get-app";
import { PhoneShot } from "@/components/landing/phone-shot";
import { Moon, NightSky, type Glint } from "@/components/scene/night-sky";
import { DearestInside, LastAwake, NightShelf, PocketDoor } from "@/components/scene/story";
import { cn } from "@/lib/utils";

/**
 * One voice remembers a father closing the door at night, and closes the phone's door the
 * same way. It could be a child, a young person or a parent, so no word gives away which.
 * It ends on why he did it, in his own words, said again by the one who heard them, and on
 * the verse the name وقاية comes from: yourselves first, then your families.
 * Gentle on purpose: safety and love, never guilt, fear or what someone may have seen.
 */
const SCENES: { title: string; text: React.ReactNode; art: React.ReactNode }[] = [
  {
    title: "كان أبي آخر من ينام",
    text: "يطفئ المصابيح، ويغلق الباب، ويقول: بسم الله. أسمعه من سريري، فيطمئن قلبي وأنام.",
    art: <LastAwake />,
  },
  {
    title: "كبرتُ، وصار في جيبي باب",
    text: "هاتف صغير يفتح على الدنيا كلها: على العلم والأهل والأصحاب، وعلى ما لا نحبه لأنفسنا ولا لأولادنا.",
    art: <PocketDoor />,
  },
  {
    title: "فأغلقناه باسم الله أيضًا",
    text: "ركّبنا وقاية على هواتف البيت، كبيرها وصغيرها. ما يؤذي القلب لا يُفتح، ويظهر مكانه دعاء هادئ. وكل ما نحتاجه كما هو.",
    art: (
      <div className="relative">
        <NightShelf />
        <PhoneShot
          src="/app/pause.webp"
          alt="شاشة «وقفة هادئة» في تطبيق وقاية: اللهم إني أسألك الهدى والتقى والعفاف والغنى"
          className="absolute bottom-[13%] left-1/2 w-[33%] -translate-x-1/2 rounded-[1.5rem] p-1 sm:rounded-[2rem] sm:p-1.5 [&_img]:rounded-[1.25rem] sm:[&_img]:rounded-[1.65rem]"
        />
      </div>
    ),
  },
  {
    title: "سألتُه: ممَّ تخاف يا أبي؟",
    text: (
      <>
        <p>قال: لا أغلق الباب خوفًا. أغلقه لأن في الداخل أغلى ما أملك. والله أمرنا أن نقي أنفسنا وأهلنا:</p>
        <blockquote className="mt-5 border-s-4 border-teal-500 ps-5">
          <p className="font-quran text-balance text-[1.75rem] font-bold leading-[2] text-brand-900 sm:text-[2.125rem] sm:leading-[2]">
            ﴿ قُوا أَنْفُسَكُمْ وَأَهْلِيكُمْ نَارًا ﴾
          </p>
          <p className="text-base font-bold text-teal-800">سورة التحريم، الآية ٦</p>
        </blockquote>
        <p className="mt-5">
          ومن كلمة «قُوا» جاء اسم «وقاية». واليوم أغلق باب الهاتف، وأقولها مثله:
          <br />
          <strong className="font-extrabold text-brand-900">لأن في الداخل أغلى ما أملك.</strong>
        </p>
      </>
    ),
    art: <DearestInside />,
  },
];

/** In the page's margins, beside the words. */
const GLINTS: Glint[] = [
  [4, 5, 12, 6, 0],
  [95, 9, 13, 7, 2],
  [42, 3.5, 14, 6.5, 3],
  [47, 9, 9, 5.5, 1],
  [36, 12, 10, 7, 4.5],
  [70, 2.5, 9, 6, 2],
  [3, 22, 9, 5, 3],
  [96, 30, 10, 6.5, 0.5],
  [50, 37, 9, 6, 4],
  [4.5, 45, 12, 7, 1.5],
  [95, 54, 9, 5.5, 2.5],
  [3.5, 66, 10, 6.5, 3.5],
];

export function OneNight() {
  return (
    // Dawn breaks right between the third scene and the last, whose words are dark.
    <section className="relative overflow-hidden bg-[linear-gradient(var(--color-brand-950),var(--color-brand-900)_22%,var(--color-teal-800)_36%,var(--color-teal-600)_49%,var(--color-teal-300)_59%,var(--color-mint-100)_71%,var(--color-mint-50)_82%)] md:bg-[linear-gradient(var(--color-brand-950),var(--color-brand-900)_22%,var(--color-teal-800)_44%,var(--color-teal-600)_57%,var(--color-teal-300)_64%,var(--color-mint-100)_76%,var(--color-mint-50)_88%)] pb-24 pt-24 text-white sm:pb-36 sm:pt-32">
      <NightSky count={150} openTop={4} glints={GLINTS} className="bottom-auto h-[56%] mask-[linear-gradient(#000_60%,transparent)]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <Moon className="left-5 -top-4 w-24 sm:-top-8 sm:w-32 lg:left-24 lg:-top-12 lg:w-52" />
        <Reveal className="pt-32 sm:pt-0">
          <h2 className="max-w-xl text-balance text-4xl font-extrabold leading-snug sm:text-6xl sm:leading-snug">باب يُغلق باسم الله</h2>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-9 text-brand-100 sm:text-xl sm:leading-10">حكاية من كل بيت.</p>
        </Reveal>

        <ol className="mt-24 space-y-24 sm:mt-36 sm:space-y-36">
          {SCENES.map((scene, i) => {
            const dawn = i === SCENES.length - 1;
            return (
              <li key={scene.title} className="grid items-center gap-9 md:grid-cols-2 md:gap-16">
                <Reveal className={cn(i % 2 === 1 && "md:order-2", dawn && "text-brand-900")}>
                  <h3 className="text-balance text-[2.125rem] font-extrabold leading-snug sm:text-5xl sm:leading-snug">{scene.title}</h3>
                  <div className={cn("mt-5 max-w-md text-pretty text-xl leading-10", dawn ? "text-brand-800" : "text-brand-50")}>{scene.text}</div>
                </Reveal>
                <Reveal delay={120}>{scene.art}</Reveal>
              </li>
            );
          })}
        </ol>

        <Reveal className="mt-28 flex flex-col items-center text-center text-brand-900 sm:mt-44">
          <blockquote className="max-w-4xl text-balance text-3xl font-extrabold leading-[1.9] text-brand-800 sm:text-5xl sm:leading-[1.8]">
            «أَغْلِقُوا الْأَبْوَابَ، وَاذْكُرُوا اسْمَ الله، فَإِنَّ الشَّيْطَانَ لَا يَفْتَحُ بَابًا مُغْلَقًا»
          </blockquote>
          <p className="mt-4 font-bold text-teal-700">متفق عليه</p>
          <p className="mt-8 max-w-xl text-pretty text-xl leading-10 text-ink-700">لأولادك، ولك. أغلق باب الهاتف الليلة باسم الله.</p>
          <GetApp className="mt-8" />
        </Reveal>
      </div>
    </section>
  );
}
