import { Baby, HeartHandshake, User, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/landing/section-heading";
import { MediaFrame } from "@/components/landing/media-frame";

const AUDIENCES: {
  icon: LucideIcon;
  kicker: string;
  title: string;
  text: string;
  src: string;
  alt: string;
  hint: string;
}[] = [
  {
    icon: Baby,
    kicker: "للآباء والأمهات",
    title: "طفولةٌ لا يسرقها هاتف",
    text: "أنت لا تستطيع الوقوف خلف كل شاشة. وقاية تقف عنها — تحجب ما لا تريد أن تصله عيونهم، في البيت وخارجه.",
    src: "/img4.webp",
    alt: "أمّ مع أطفالها في بيتهم",
    hint: "أمّ/أب مع الأطفال في لحظة دافئة داخل البيت — تصوير واقعي لا مُفتعل",
  },
  {
    icon: HeartHandshake,
    kicker: "للأزواج",
    title: "بيتٌ تسكن إليه القلوب",
    text: "الإباحية تُطفئ الدفء وتزرع الجفاء. اتفقا على قائمة حجب واحدة تحميان بها بيتكما — وتبقى بينكما.",
    src: "/people/couple.webp",
    alt: "كوبا شاي وفانوس مضيء أمام نافذة تطل على مسجد وقت المغرب",
    hint: "كوبا شاي وفانوس أمام نافذة — بلا أشخاص",
  },
  {
    icon: User,
    kicker: "لنفسك",
    title: "عزيمةٌ تحتاج بابًا مغلقًا",
    text: "أصدقُ العزائم تنكسر عند أول ضغطة. اجعل الباب مغلقًا قبل أن تضعف — وقاية تحجب عنك ما عزمت على تركه.",
    src: "/people/self.webp",
    alt: "مصحف على حامله وهاتف مغلق وُضع جانبًا أمام نافذة وقت الفجر",
    hint: "مصحف وهاتف مغلق أمام نافذة وقت الفجر — بلا أشخاص",
  },
];

export function Audience() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <SectionHeading
        eyebrow="لمن وقاية؟"
        title="لكل بيتٍ يريد أن يبقى طاهرًا"
        subtitle="سواء كنت تحمي أطفالك، أو تحصّن بيتك، أو تعين نفسك على عزيمة عقدتها — وقاية معك."
      />

      <div className="mt-8 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-3">
        {AUDIENCES.map((item, i) => (
          <Reveal key={item.kicker} delay={i * 90}>
            <article className="group relative h-full overflow-hidden rounded-4xl bg-brand-900 shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-lift">
              <MediaFrame
                src={item.src}
                alt={item.alt}
                hint={item.hint}
                ratio="aspect-3/4"
                imgClassName="transition-transform duration-[900ms] group-hover:scale-105"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-brand-950/95 via-brand-950/45 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-mint-200 backdrop-blur">
                  <item.icon className="size-3.5" />
                  {item.kicker}
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-white sm:text-xl">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-7 text-brand-100/90">
                  {item.text}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
