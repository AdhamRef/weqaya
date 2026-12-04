import { Apple, ArrowLeft, Download, Gift, ShieldCheck, Smartphone, Wifi } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { AppDownloadLink, OtherPlatformLink } from "@/components/app-download-link";
import { MediaFrame } from "@/components/landing/media-frame";

const CHIPS = [
  { icon: Gift, label: "مجانية ١٠٠٪" },
  { icon: Wifi, label: "على كل أجهزتك" },
  { icon: ShieldCheck, label: "جاهزة في أقل من ٣ دقائق" },
];

export function FinalCta() {
  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-4xl bg-brand-800 shadow-lift sm:rounded-[2.5rem]">
        {/* Background art */}
        <div aria-hidden className="absolute inset-0">
          <MediaFrame
            src="/cta-bg.webp"
            alt=""
            hint="بيت مضيء ليلًا / عائلة مجتمعة في سكينة — لقطة عريضة هادئة تُستخدم خلفيةً"
            ratio="absolute inset-0"
            className="opacity-30"
          />
          <div className="absolute inset-0 bg-linear-to-t from-brand-900 via-brand-800/90 to-brand-800/75" />
          <div className="absolute inset-0 bg-aurora opacity-40" />
        </div>

        <div className="relative px-5 py-12 text-center sm:px-6 sm:py-20">
          <p className="font-latin text-xs font-bold uppercase tracking-widest text-mint-200 sm:text-sm">
            سورة التحريم
          </p>
          <h2 className="mt-3 text-balance text-2xl font-extrabold leading-snug text-white sm:text-4xl">
            ﴿ يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا ﴾
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-7 text-brand-100 sm:mt-5 sm:text-lg sm:leading-8">
            حمايةُ من تحبّ أمانةٌ في عنقك. ابدأ اليوم في أقل من ٣ دقائق، ومجانًا
            بالكامل لأن بيتًا طاهرًا وقلوبًا مطمئنّة يستحقّان كل جهد.
          </p>

          <div className="mt-7 flex flex-col items-center gap-3 sm:mt-9">
            <div className="flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
              <AppDownloadLink
                className={buttonClasses({
                  variant: "secondary",
                  size: "lg",
                  className: "group bg-white text-brand-700 hover:bg-mint-500 hover:text-white",
                })}
                iosChildren={
                  <>
                    <Apple className="size-5" />
                    ثبّت وقاية على الآيفون
                    <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
                  </>
                }
              >
                <Download className="size-5" />
                حمّل تطبيق وقاية لأندرويد
                <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
              </AppDownloadLink>
              <OtherPlatformLink
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/40 bg-white/10 text-white hover:bg-white/20 hover:border-white/60",
                })}
                iosLabel={
                  <>
                    <Apple className="size-5" />
                    للآيفون والآيباد
                  </>
                }
                androidLabel={
                  <>
                    <Smartphone className="size-5" />
                    لأندرويد
                  </>
                }
              />
            </div>
            <a
              href="/start"
              className="text-sm font-bold text-brand-200 underline decoration-brand-400 underline-offset-4 transition-colors hover:text-white"
            >
              أو فعّل الحماية من الموقع بدون تطبيق
            </a>
          </div>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 sm:mt-9 sm:gap-x-7">
            {CHIPS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 text-xs font-bold text-brand-100 sm:text-sm"
              >
                <Icon className="size-4 text-mint-300" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
