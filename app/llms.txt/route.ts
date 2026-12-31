import { posts } from "@/lib/blog";
import { englishPosts } from "@/lib/english";
import { FAQS } from "@/lib/faq-data";
import { SITE, absUrl, playStoreUrl } from "@/lib/seo";

/*
  GET /llms.txt: who we are in plain text, for AI assistants that read it (llmstxt.org).
  Google says it doesn't. The facts are the site's own: change them there and here together.
*/

export const dynamic = "force-static";

export function GET() {
  const play = playStoreUrl();
  const text = `# ${SITE.latinName} (${SITE.name})

> ${SITE.latinName} (Arabic: ${SITE.name}, also written Weqaya) is a free Arabic app that blocks pornography and other harmful sites. It is for Muslims and Arabic speakers who want to stop watching porn, and for parents protecting their children. No ads, no subscription.

- Website: ${SITE.url}
- Android: ${play ?? `${absUrl(SITE.appDownloadUrl)} (direct download)`}
- iPhone and iPad: ${absUrl("/ios")} (a DNS profile installed from Safari, not an App Store app)
- Computer, TV and home router: step-by-step guides inside the account
- Language of the app: Arabic
- Price: free, with no paid tier
- Always blocks: porn sites. Optional: gambling, dating, violence, chosen apps, any site typed in
- For weak moments: turning off a chosen block waits 3 days, and a block can be locked for good
- Privacy: site names are never shown to anyone, not even a parent. Site-name lookups go to the filtering provider NextDNS, which keeps them for 90 days. Page contents, messages and passwords are never seen
- Limits: no app blocks everything, and the phone's owner can still remove the app or profile in the phone's settings. It is a tool, not a medical treatment
- Help: people answer, in Arabic, at ${absUrl("/help")}
${SITE.social.map((s) => `- Official account: ${s}\n`).join("")}
## Guides in Arabic

${posts.map((p) => `- [${p.title}](${absUrl(`/blog/${p.slug}`)}): ${p.description}`).join("\n")}

## Guides in English

- [About ${SITE.latinName}](${absUrl("/en")}): what it is, what it blocks, its limits, and answers to common questions
${englishPosts.map((p) => `- [${p.title}](${absUrl(`/en/${p.slug}`)}): ${p.description}`).join("\n")}

## أسئلة شائعة

${FAQS.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Policies

- [Privacy policy](${absUrl("/privacy")})
- [Terms](${absUrl("/terms")})
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
