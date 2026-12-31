import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { OneNight } from "@/components/landing/one-night";
import { Letters } from "@/components/landing/letters";
import { Protect } from "@/components/landing/protect";
import { Trust } from "@/components/landing/trust";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { VolunteerSection } from "@/components/volunteer/volunteer-section";
import { Reveal } from "@/components/reveal";
import { ButtonLink } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { FAQS } from "@/lib/faq-data";
import { SITE, graph, faqSchema, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ path: "/", title: SITE.title, description: SITE.description, twin: "/en" });

/** One night, from the dark street at the top to the same street at dawn. */
export default function Home() {
  return (
    <>
      {/* Signed-in people never see this page (proxy.ts), so it can be ready before anyone asks. */}
      <SiteHeader guest />
      <JsonLd data={graph(faqSchema(FAQS))} />
      <main>
        <Hero />
        <OneNight />
        <Letters />
        <Protect />
        <Trust />

        <section id="faq" className="scroll-mt-16 bg-white py-20 sm:py-28">
          <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 sm:px-6 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
            <Reveal className="lg:sticky lg:top-28">
              <h2 className="text-balance text-4xl font-extrabold leading-snug text-brand-800 sm:text-5xl sm:leading-snug">اسأل قبل أن تبدأ</h2>
              <p className="mt-3 text-pretty text-lg leading-9 text-ink-700">ولو بقي سؤال، اكتب لنا. يرد عليك إنسان، لا برنامج.</p>
              <ButtonLink href="/help" variant="outline" className="mt-5">
                تواصل معنا
              </ButtonLink>
            </Reveal>
            <Faq />
          </div>
        </section>

        <section id="volunteer" className="scroll-mt-20 bg-white">
          <Reveal className="mx-auto max-w-6xl px-4 sm:px-6">
            <VolunteerSection />
          </Reveal>
        </section>

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
