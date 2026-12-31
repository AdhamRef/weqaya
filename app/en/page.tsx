import type { Metadata } from "next";
import Link from "next/link";
import { EnglishFaq, EnglishShell, GetAppEnglish } from "@/components/en/shell";
import { PageHero } from "@/components/scene/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { englishPosts } from "@/lib/english";
import { faqSchema, graph, pageMeta } from "@/lib/seo";

// Not for search results: whoever searches our name must land on the Arabic home page.
// The English articles stay findable, and lead here.
export const metadata: Metadata = {
  ...pageMeta({
    path: "/en",
    lang: "en",
    title: "Weekaya: free Arabic porn blocker for Muslims and families",
    description: "Weekaya (وقاية) is a free Arabic app that blocks porn on your phone and your children's. For Muslims who want to quit, and for parents. No ads, no subscription.",
  }),
  robots: { index: false, follow: true },
};

const FAQ = [
  {
    q: "What is Weekaya?",
    a: "Weekaya (وقاية, also written Weqaya) is a free Arabic app that blocks pornography and other harmful sites. It is for people who want to stop watching porn, and for parents who want to protect their children. The name comes from the Arabic word for protection, as in the Qur'an's call to protect yourselves and your families (66:6).",
  },
  {
    q: "Is it really free?",
    a: "Yes, all of it. There are no ads, no subscription and no paid tier, and we never ask for a bank card. We carry the cost ourselves, hoping for the reward from Allah.",
  },
  {
    q: "Is the app available in English?",
    a: "Not yet. The app and its support are in Arabic. If you need English, our comparison of blockers lists options that have it.",
  },
  {
    q: "Which devices does it work on?",
    a: "There is an app for Android. On iPhone and iPad you install a settings profile from our website, since there is no App Store app yet. Your account also has picture guides for computers, TVs and the home router.",
  },
  {
    q: "Can I turn it off in a weak moment?",
    a: "Not easily, and that is the point. Turning off a block you chose takes 3 days, and you can lock a block for good. The phone still belongs to you: the app or profile can be removed in the phone's settings.",
  },
  {
    q: "What can Weekaya see?",
    a: "The names of the sites your device looks up go to our filtering provider, NextDNS, which keeps them for 90 days and then deletes them. We never show site names to anyone, not even a parent, and we can't see page contents, messages or passwords.",
  },
];

export default function EnglishHome() {
  return (
    <EnglishShell>
      <JsonLd data={graph(faqSchema(FAQ))} />
      <main>
        <PageHero
          title="Close the door your phone leaves open"
          lead="Weekaya is a free Arabic app that blocks porn and harmful sites, for Muslims who want to quit and for parents who want to protect their children."
        >
          <GetAppEnglish className="mt-8" />
          <p className="mt-5 text-brand-100">The app is in Arabic. No ads, no subscription.</p>
        </PageHero>

        <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-20">
          <div className="article-prose">
            <h2>What it does</h2>
            <ul>
              <li>
                <strong>Porn sites are always blocked</strong>, in every browser and app on the phone.
              </li>
              <li>You can add gambling, dating, violence, chosen apps, or any site you type in.</li>
              <li>
                <strong>Turning off a block takes 3 days</strong>, so the decision is made with a clear head.
              </li>
              <li>It protects without spying: nobody sees the names of the sites, not even a parent.</li>
            </ul>

            <h2>What it can&apos;t do</h2>
            <p>
              No app blocks everything, and none replaces a good conversation with your child or help from a professional. Weekaya doesn&apos;t limit screen time, and it isn&apos;t in Apple&apos;s App Store.
            </p>

            <h2>Read next</h2>
            <ul>
              {englishPosts.map((p) => (
                <li key={p.slug}>
                  <Link href={`/en/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>

            <h2>Common questions</h2>
          </div>
          <EnglishFaq items={FAQ} />
        </div>
      </main>
    </EnglishShell>
  );
}
