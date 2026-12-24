import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PageHero } from "@/components/scene/page-hero";

export interface LegalSection {
  heading: string;
  paras: string[];
}

export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <SiteHeader night />
      <main>
        <PageHero title={title} lead={intro} className="max-w-3xl">
          <p className="mt-5 text-[0.9375rem] font-bold text-mint-200">آخر تحديث: {updated}</p>
        </PageHero>

        <div className="mx-auto max-w-3xl space-y-12 px-5 py-14 sm:px-6 sm:py-20">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-2xl font-extrabold text-brand-800">{s.heading}</h2>
              {s.paras.map((p, i) => (
                <p key={i} className="mt-3 text-pretty text-[1.0625rem] leading-9 text-ink-700">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
