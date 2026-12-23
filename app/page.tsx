import type { Metadata } from "next";
import { LifeBuoy, MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { Protect } from "@/components/landing/protect";
import { Audience } from "@/components/landing/audience";
import { WhyUs } from "@/components/landing/why-us";
import { FinalCta } from "@/components/landing/final-cta";
import { Faq } from "@/components/landing/faq";
import { SectionHeading } from "@/components/landing/section-heading";
import { VolunteerSection } from "@/components/volunteer/volunteer-section";
import { Reveal } from "@/components/reveal";
import { ButtonLink } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { FAQS } from "@/lib/faq-data";
import { graph, faqSchema } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <SiteHeader />
      <JsonLd data={graph(faqSchema(FAQS))} />
      <main>
        <Hero />
        <Protect />
        <Audience />
        <WhyUs />

        {/* ── FAQ ──────────────────────────────────── */}
        <section id="faq" className="scroll-mt-20 bg-surface-muted py-12 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
            <div className="lg:sticky lg:top-24">
              <SectionHeading
                align="start"
                eyebrow="أسئلة يطرحها الجميع"
                title="كل ما تريد معرفته قبل أن تبدأ"
                subtitle="وإن بقي لديك سؤال، نحن هنا لمساعدتك في أي وقت."
              />
              <Reveal delay={120}>
                <div className="mt-6 rounded-4xl border border-border bg-white p-6 shadow-soft sm:mt-8">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-soft">
                    <LifeBuoy className="size-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-brand-800">
                    ما زال لديك سؤال؟
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-ink-500">
                    اسألنا مباشرة — نساعدك في التفعيل خطوة بخطوة، ولو لم تكن لك
                    خبرة تقنية.
                  </p>
                  <ButtonLink href="/help" variant="outline" className="mt-5 w-full">
                    <MessageCircle className="size-4" />
                    تواصل معنا
                  </ButtonLink>
                </div>
              </Reveal>
            </div>

            <Reveal>
              <Faq />
            </Reveal>
          </div>
        </section>

        <section id="volunteer" className="scroll-mt-20 px-4 pt-12 sm:px-6 sm:pt-20">
          <Reveal className="mx-auto max-w-5xl">
            <VolunteerSection />
          </Reveal>
        </section>

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
