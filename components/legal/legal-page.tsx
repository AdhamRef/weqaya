import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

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
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-800 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-ink-400">آخر تحديث: {updated}</p>
        <p className="mt-6 text-lg leading-8 text-ink-600">{intro}</p>

        <div className="mt-10 space-y-8">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-xl font-extrabold text-brand-800">{s.heading}</h2>
              {s.paras.map((p, i) => (
                <p key={i} className="mt-3 leading-8 text-ink-600">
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
