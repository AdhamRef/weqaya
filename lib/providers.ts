import type { DnsProvider } from "./types";

/**
 * The Weqaya protection engine — NextDNS.
 *
 * Weqaya provisions and manages a personal, fully-customizable NextDNS profile
 * for every person: it blocks every category we support (content, apps, social,
 * gaming, streaming, malware) per-device, with reports and instant updates.
 * This is the single provider the whole product is built around.
 */
export const PROVIDERS: DnsProvider[] = [
  {
    id: "nextdns",
    name: "حماية وقاية",
    vendor: "NextDNS",
    tagline: "حماية مخصّصة بالكامل، تتحكّم فيها كما تريد",
    description:
      "ملف حماية شخصي قابل للتخصيص بالكامل: يحجب المحتوى الإباحي والمقامرة والمواعدة والتواصل الاجتماعي والألعاب ومنصات البث والبرمجيات الخبيثة — لكل جهاز على حدة، مع تقارير مفصّلة وتحديث فوري لما يُحجب في أي وقت.",
    ipv4: ["45.90.28.0", "45.90.30.0"],
    ipv6: ["2a07:a8c0::", "2a07:a8c1::"],
    doh: "https://dns.nextdns.io/",
    blocks: [
      "pornography",
      "malware",
      "violence",
      "gambling",
      "dating",
      "social",
      "gaming",
      "streaming",
    ],
    strengths: [
      "pornography",
      "malware",
      "gambling",
      "dating",
      "social",
      "gaming",
      "streaming",
    ],
    ratings: { protection: 5, privacy: 5, speed: 4, ease: 4 },
    free: true,
    requiresAccount: false,
    customizable: true,
    goodFor: ["self", "child", "teen", "family", "organization"],
    pros: [
      "يحجب كل ما تريد بدقة — من الإباحية إلى التطبيقات والألعاب والبث",
      "تحكّم منفصل لكل جهاز مع تقارير وتحليلات",
      "خصوصية وحماية على أعلى مستوى، وتحديث فوري لإعداداتك",
    ],
    cons: [
      "يحتاج خطوة إعداد بسيطة على كل جهاز (نرشدك خطوة بخطوة)",
    ],
    accent: "teal",
  },
];

/** Look up a provider by id. */
export function getProvider(id: string): DnsProvider | undefined {
  return PROVIDERS.find((p) => p.id === id);
}
