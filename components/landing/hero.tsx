import { City } from "@/components/scene/city";
import { Stars } from "@/components/scene/stars";
import { GetApp } from "@/components/landing/get-app";
import { PhoneShot } from "@/components/landing/phone-shot";

/** Night over the street, and homes lighting up one by one. */
export function Hero() {
  return (
    <section className="relative -mt-18 overflow-hidden bg-linear-to-b from-brand-950 from-10% via-brand-800 via-60% to-teal-800 text-white">
      <Stars className="inset-x-0 top-0 h-28 w-full opacity-70 lg:inset-x-auto lg:end-0 lg:h-full lg:w-[52%] lg:opacity-100" />
      <div className="relative z-10 mx-auto grid max-w-6xl px-5 pt-28 sm:px-6 lg:min-h-[61rem] lg:grid-cols-[1.2fr_0.8fr] lg:gap-8 lg:pt-40">
        <div className="animate-fade-up">
          <h1>
            <span className="block text-base font-bold leading-7 text-mint-200 sm:text-lg">تطبيق مجاني يحجب الإباحية، لأولادك ولك</span>
            <span className="mt-4 block text-[3.5rem] font-extrabold leading-[1.18] sm:text-7xl sm:leading-[1.18] lg:text-[6rem]">
              بعد هذا الليل <span className="text-mint-200">فجر</span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-9 text-brand-100 sm:text-xl sm:leading-10">
            ليلُ ابنك مع شاشة لا تراها، وليلُك أنت حين تقاوم وحدك. وقاية يغلق الباب على موبايله وموبايلك، قبل أن يصل الأذى.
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
    </section>
  );
}
