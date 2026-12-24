import { Reveal } from "@/components/reveal";
import { PhoneShot } from "@/components/landing/phone-shot";
import { DawnRoom, SleepingHouse, StudyRoom } from "@/components/scene/rooms";
import { cn } from "@/lib/utils";

/** One night, one home: the child's evening, the parents' round, your hard hour, and dawn. */
const HOURS: { time: string; at: string; title: string; text: string; art: React.ReactNode }[] = [
  {
    time: "٩:١٥",
    at: "21:15",
    title: "ابنك يذاكر على الموبايل",
    text: "وسط الدرس يظهر إعلان، وخلفه موقع لا يليق بعمره. لا يفتح الموقع، ويكمل ابنك درسه.",
    art: <StudyRoom />,
  },
  {
    time: "١١:٤٠",
    at: "23:40",
    title: "تمرّ على غرفهم وتطفئ النور",
    text: "أغلقتَ باب البيت، والنوافذ. والباب الذي لا تراه، في جيوبهم، مغلق هو أيضًا.",
    art: <SleepingHouse />,
  },
  {
    time: "٢:٠٠",
    at: "02:00",
    title: "الكل نائم، إلا أنت وهاتفك",
    text: "تضعف لحظة، فلا يفتح الموقع. تظهر لك كلمة هادئة ودعاء، حتى تمرّ الدقيقة الأصعب.",
    art: <PhoneShot src="/app/pause.webp" alt="شاشة «وقفة هادئة» في التطبيق، وفيها دعاء" className="mx-auto w-60 sm:w-68" />,
  },
  {
    time: "٤:٥٢",
    at: "04:52",
    title: "الأذان، والبيت كله بخير",
    text: "تقوم بقلب خفيف، وتوقظ ابنك للصلاة. لا ندم على الليلة، ولا خوف مما رآه.",
    art: <DawnRoom />,
  },
];

export function OneNight() {
  return (
    <section className="bg-[linear-gradient(var(--color-brand-950),var(--color-brand-900)_22%,var(--color-teal-800)_50%,var(--color-teal-600)_70%,var(--color-teal-300)_80%,var(--color-mint-100)_91%,var(--color-mint-50))] pb-20 pt-24 text-white sm:pb-28 sm:pt-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Reveal>
          <h2 className="text-balance text-4xl font-extrabold leading-snug sm:text-6xl sm:leading-snug">ليلة واحدة، في بيت واحد</h2>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-9 text-brand-100">كيف تمرّ على ابنك، وعليك، ووقاية في البيت.</p>
        </Reveal>

        <ol className="mt-16 space-y-20 sm:mt-24 sm:space-y-32">
          {HOURS.map((h, i) => {
            const dawn = i === HOURS.length - 1;
            return (
              <li key={h.at} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
                <Reveal className={cn(i % 2 === 1 && "md:order-2", dawn && "text-brand-900")}>
                  <time dateTime={h.at} className={cn("block text-[4.75rem] font-extrabold leading-tight sm:text-[7.5rem]", dawn ? "text-teal-800" : "text-mint-200")}>
                    {h.time}
                  </time>
                  <h3 className="mt-1 text-balance text-2xl font-extrabold leading-normal sm:text-[2.125rem] sm:leading-normal">{h.title}</h3>
                  <p className={cn("mt-3 max-w-md text-pretty text-lg leading-9", dawn ? "text-brand-800" : "text-brand-50")}>{h.text}</p>
                </Reveal>
                <Reveal delay={120}>{h.art}</Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
