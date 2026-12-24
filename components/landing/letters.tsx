import { Reveal } from "@/components/reveal";
import { ShieldFace } from "@/components/ui/shield-face";
import { cn } from "@/lib/utils";

/** «Guard yourselves and your families»: a letter for each. */
export function Letters() {
  return (
    <section className="overflow-hidden bg-mint-50 pb-20 sm:pb-32">
      <Reveal className="mx-auto max-w-4xl px-5 text-center sm:px-6">
        <blockquote className="font-quran text-balance text-[2rem] font-bold leading-[2] text-brand-800 sm:text-[3.375rem] sm:leading-[1.9]">
          ﴿ يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا ﴾
        </blockquote>
        <p className="mt-3 font-bold text-teal-700">سورة التحريم، الآية ٦</p>
        <h2 className="mt-16 text-3xl font-extrabold text-brand-800 sm:mt-24 sm:text-5xl">رسالتان من وقاية</h2>
      </Reveal>

      <div className="mx-auto mt-10 grid max-w-6xl items-start gap-8 px-5 sm:mt-14 sm:px-6 lg:grid-cols-2">
        <Letter to="إلى من يخاف على أولاده،">
          <p>لا تستطيع أن تقف خلف كل شاشة، ولا أن تسهر كل ليلة.</p>
          <p>
            وليس هذا تقصيرًا منك. <Mark>الباب مفتوح في جيوبهم.</Mark>
          </p>
          <p>وقاية يقف عنده حين لا تكون بجانبهم. لا يتجسّس عليهم، ولا يريك ما فتحوا. يغلق الباب فقط، ويبقى الكلام معهم لك أنت.</p>
        </Letter>
        <Letter to="إلى من يقاوم وحده،" delay={120} className="lg:mt-20">
          <p>نعرف أنك حاولت. حذفتَ، وعاهدتَ، ثم عدت.</p>
          <p>
            لم تكن وحدك في هذا، ولم تنتهِ القصة. <Mark>كان الباب مفتوحًا.</Mark>
          </p>
          <p>وقاية يغلقه عنك في اللحظة التي تضعف فيها، فلا تبدأ المعركة من جديد كل ليلة. وباب التوبة مفتوح، مهما طال الطريق.</p>
        </Letter>
      </div>
    </section>
  );
}

function Mark({ children }: { children: React.ReactNode }) {
  return <strong className="bg-linear-to-t from-mint-200 from-35% to-transparent to-35% font-extrabold text-brand-900">{children}</strong>;
}

function Letter({ to, delay, className, children }: { to: string; delay?: number; className?: string; children: React.ReactNode }) {
  return (
    <Reveal delay={delay} className={className}>
      <article className={cn("relative overflow-hidden rounded-lg bg-white px-6 pb-9 pt-12 shadow-card sm:px-12 sm:pb-12 sm:pt-16")}>
        {/* The envelope's edge, in the logo's colours. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(115deg,var(--color-brand-500)_0_26px,transparent_26px_40px,var(--color-mint-300)_40px_66px,transparent_66px_80px)]"
        />
        <h3 className="text-balance text-[1.75rem] font-extrabold leading-snug text-brand-800 sm:text-4xl sm:leading-snug">{to}</h3>
        <div className="mt-6 space-y-4 text-pretty text-lg leading-9 text-ink-700 sm:text-xl sm:leading-10">{children}</div>
        <p className="mt-8 flex items-center gap-3.5 text-lg font-extrabold text-brand-700">
          <ShieldFace mood="happy" className="h-14 w-auto" />
          معك، وقاية
        </p>
      </article>
    </Reveal>
  );
}
