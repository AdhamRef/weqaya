import { City } from "@/components/scene/city";
import { Mist, NightSky, type Glimmer } from "@/components/scene/night-sky";
import { GetApp } from "@/components/landing/get-app";
import { PhoneShot } from "@/components/landing/phone-shot";

/** Around the phone and between it and the words, never on them. */
const GLIMMERS: Glimmer[] = [
  [3.5, 13, 2, 7, 0],
  [7.5, 34, 1.5, 5.5, 2],
  [2.5, 52, 2, 8, 4],
  [33, 10, 1.5, 6, 1],
  [38.5, 22, 2.5, 9, 3],
  [35.5, 41, 1.5, 6.5, 5],
  [41, 52, 2, 7.5, 2.5],
  [31.5, 60, 1.5, 5, 0.5],
  [96.5, 24, 2, 8.5, 1.5],
  [94, 48, 1.5, 6, 4.5],
];

/** Night over the street, and homes lighting up one by one. */
export function Hero() {
  return (
    <section className="relative -mt-18 overflow-hidden bg-linear-to-b from-brand-950 from-10% via-brand-800 via-60% to-teal-800 text-white">
      <NightSky glimmers={GLIMMERS}>
        <span className="sky-meteor absolute left-[46%] top-[7%] hidden h-px w-28 bg-linear-to-r from-white/80 to-transparent lg:block" />
      </NightSky>
      <div className="relative z-10 mx-auto grid max-w-6xl px-5 pt-28 sm:px-6 lg:min-h-[61rem] lg:grid-cols-[1.2fr_0.8fr] lg:gap-8 lg:pt-40">
        <div className="animate-fade-up">
          <h1>
            <span className="block text-base font-bold leading-7 text-mint-200 sm:text-lg">تطبيق مجاني يحجب الإباحية، لأولادك ولك</span>
            <span className="mt-4 block text-[3.5rem] font-extrabold leading-[1.18] sm:text-7xl sm:leading-[1.18] lg:text-[6rem]">
              بعد هذا الليل <span className="text-mint-200">فجر</span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-9 text-brand-100 sm:text-xl sm:leading-10">
            تغلق باب بيتك كل ليلة لتنام مطمئنًا. وقاية يغلق باب الموبايل أيضًا، على ما لا تحبه لأولادك ولا لنفسك.
          </p>
          <GetApp tone="night" className="mt-9" />
          <p className="mt-5 text-[0.9375rem] leading-7 text-brand-200">بلا إعلانات ولا اشتراك. جاهز في دقائق.</p>
        </div>

        <div className="relative mt-14 flex justify-center lg:mt-0">
          <div aria-hidden className="absolute -top-16 size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgb(118_209_187/0.3),rgb(118_209_187/0.1)_55%,transparent)]" />
          <PhoneShot src="/app/home-wink.webp" alt="شاشة تطبيق وقاية: موبايلك محمي" priority className="relative -mb-24 w-60 sm:w-72 lg:mb-0 lg:h-fit" />
        </div>
      </div>
      <City className="relative h-52 sm:h-72 lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-[19rem]" />
      <Mist className="bottom-6 z-10 h-36 sm:h-56" />
    </section>
  );
}
