import { City } from "@/components/scene/city";
import { GetApp } from "@/components/landing/get-app";
import { Reveal } from "@/components/reveal";
import { ShieldFace } from "@/components/ui/shield-face";

/** The same street as the top of the page, at dawn. It stands on the footer. */
export function FinalCta() {
  return (
    <section className="relative mt-20 overflow-hidden bg-linear-to-b from-white via-mint-100 to-mint-300 sm:mt-28">
      <div aria-hidden className="absolute bottom-0 left-1/2 size-[46rem] -translate-x-1/2 translate-y-1/3 rounded-full bg-[radial-gradient(closest-side,#fff,rgb(255_255_255/0.5)_50%,transparent)]" />
      <Reveal className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pt-16 text-center sm:px-6 sm:pt-24">
        <ShieldFace mood="happy" className="h-28 w-auto sm:h-32" />
        <h2 className="mt-7 text-balance text-4xl font-extrabold leading-snug text-brand-800 sm:text-6xl sm:leading-snug">اجعل الليلة أول ليلة مطمئنة</h2>
        <p className="mt-4 max-w-xl text-pretty text-lg leading-9 text-brand-700">لأولادك، ولك. حمّل التطبيق، واختر ما تحجبه، ثم اقفله. ونحن معك لو تعثّرت خطوة.</p>
        <GetApp className="mt-8" />
        <a href="/start" className="mt-4 inline-flex min-h-11 items-center text-[0.9375rem] font-bold text-teal-800 underline decoration-teal-600/40 decoration-1 underline-offset-8 hover:decoration-teal-800">
          أو فعّل الحماية من الموقع بدون تطبيق
        </a>
      </Reveal>
      <City dawn className="relative mt-10 h-44 sm:h-72" />
    </section>
  );
}
