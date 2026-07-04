import type { DnsProvider } from "./types";

/**
 * The Weqaya DNS provider catalog.
 *
 * These are real, well-established public DNS resolvers. Ratings and
 * strengths reflect their documented, real-world behavior so the
 * recommendation engine gives honest, defensible advice.
 *
 * Later this moves into MongoDB (managed from the admin panel), but the
 * shape stays identical so nothing downstream has to change.
 */
export const PROVIDERS: DnsProvider[] = [
  {
    id: "cloudflare-families",
    name: "كلاودفلير للعائلات",
    vendor: "Cloudflare for Families",
    tagline: "أسرع حماية عائلية في العالم، بضغطة واحدة",
    description:
      "خدمة مجانية من كلاودفلير تحجب المحتوى الإباحي والمواقع الخبيثة، وتُعد من أسرع خوادم DNS على الإطلاق مع احترام كامل للخصوصية دون تسجيل نشاطك.",
    ipv4: ["1.1.1.3", "1.0.0.3"],
    ipv6: ["2606:4700:4700::1113", "2606:4700:4700::1003"],
    doh: "https://family.cloudflare-dns.com/dns-query",
    blocks: ["pornography", "malware"],
    strengths: ["pornography", "malware"],
    ratings: { protection: 4, privacy: 5, speed: 5, ease: 5 },
    free: true,
    requiresAccount: false,
    customizable: false,
    goodFor: ["self", "child", "teen", "family"],
    pros: [
      "أسرع أداء وأقل تأثير على سرعة الإنترنت",
      "خصوصية عالية — لا تسجيل لنشاطك",
      "إعداد فوري بلا حساب أو تطبيقات",
    ],
    cons: [
      "لا يحجب التواصل الاجتماعي أو الألعاب بشكل منفصل",
      "خيارات التخصيص محدودة",
    ],
    accent: "brand",
  },
  {
    id: "cleanbrowsing-family",
    name: "كلين براوزنج — الفلتر العائلي",
    vendor: "CleanBrowsing Family Filter",
    tagline: "الأقوى في حجب المحتوى الإباحي والصادم",
    description:
      "فلتر عائلي متخصص يحجب المواقع الإباحية والعنيفة، ويفرض وضع البحث الآمن على جوجل ويوتيوب وبينج، ويمنع المواقع المختلطة والوسائل الالتفافية. مثالي لحماية الأطفال.",
    ipv4: ["185.228.168.168", "185.228.169.168"],
    ipv6: ["2a0d:2a00:1::", "2a0d:2a00:2::"],
    doh: "https://doh.cleanbrowsing.org/doh/family-filter/",
    blocks: ["pornography", "violence", "malware", "gambling"],
    strengths: ["pornography", "violence"],
    ratings: { protection: 5, privacy: 4, speed: 4, ease: 4 },
    free: true,
    requiresAccount: false,
    customizable: false,
    goodFor: ["child", "teen", "family"],
    pros: [
      "أقوى حجب للمحتوى الإباحي والصادم",
      "يفرض البحث الآمن تلقائيًا على محركات البحث",
      "يمنع الحيل الشائعة للالتفاف على الحجب",
    ],
    cons: [
      "أبطأ قليلًا من كلاودفلير",
      "الفلتر ثابت بلا تخصيص دقيق للفئات",
    ],
    accent: "mint",
  },
  {
    id: "adguard-family",
    name: "آد جارد DNS العائلي",
    vendor: "AdGuard DNS Family",
    tagline: "حماية العائلة مع حجب الإعلانات والتتبع",
    description:
      "يحجب المحتوى الإباحي والمواقع الخبيثة، ويضيف حجب الإعلانات وأدوات التتبع مع فرض البحث الآمن. توازن ممتاز بين الحماية والخصوصية وتجربة تصفح أنظف.",
    ipv4: ["94.140.14.15", "94.140.15.16"],
    ipv6: ["2a10:50c0::bad1:ff", "2a10:50c0::bad2:ff"],
    doh: "https://family.adguard-dns.com/dns-query",
    blocks: ["pornography", "malware"],
    strengths: ["pornography", "malware"],
    ratings: { protection: 4, privacy: 5, speed: 4, ease: 4 },
    free: true,
    requiresAccount: false,
    customizable: false,
    goodFor: ["self", "child", "teen", "family"],
    pros: [
      "يحجب الإعلانات والتتبع إضافةً للمحتوى الضار",
      "خصوصية عالية وتشفير للطلبات",
      "تصفح أخف وأنظف على كل الأجهزة",
    ],
    cons: [
      "قد يعطّل بعض الإعلانات المدمجة في تطبيقات معينة",
      "لا تخصيص دقيق للفئات في النسخة المجانية",
    ],
    accent: "teal",
  },
  {
    id: "opendns-familyshield",
    name: "أوبن DNS فاميلي شيلد",
    vendor: "OpenDNS FamilyShield",
    tagline: "حماية عائلية موثوقة من سيسكو منذ سنوات",
    description:
      "خدمة عريقة من سيسكو تحجب المحتوى الإباحي والمواقع الاحتيالية، معروفة باستقرارها وموثوقيتها العالية على مدى سنوات طويلة. اختيار آمن ومجرّب.",
    ipv4: ["208.67.222.123", "208.67.220.123"],
    doh: "https://doh.opendns.com/dns-query",
    blocks: ["pornography", "malware"],
    strengths: ["pornography"],
    ratings: { protection: 4, privacy: 3, speed: 4, ease: 5 },
    free: true,
    requiresAccount: false,
    customizable: false,
    goodFor: ["self", "child", "family"],
    pros: [
      "خدمة عريقة وموثوقة ومستقرة",
      "إعداد بسيط جدًا بلا حساب",
      "بنية تحتية عالمية ضخمة من سيسكو",
    ],
    cons: [
      "خصوصية أقل مقارنةً بالبدائل الحديثة",
      "الفئات محدودة (إباحية واحتيال فقط)",
    ],
    accent: "brand",
  },
  {
    id: "nextdns",
    name: "نكست DNS",
    vendor: "NextDNS",
    tagline: "تحكم كامل ومخصّص في كل ما يُحجب",
    description:
      "منصة قابلة للتخصيص بالكامل: احجب الإباحية والمقامرة والتواصل الاجتماعي والألعاب ومنصات البث والبرمجيات الخبيثة — لكل جهاز على حدة، مع تقارير مفصلة. تحتاج إنشاء حساب مجاني وضبط الإعدادات.",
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
    strengths: ["gambling", "dating", "social", "gaming", "streaming"],
    ratings: { protection: 5, privacy: 5, speed: 4, ease: 3 },
    free: true,
    requiresAccount: true,
    customizable: true,
    goodFor: ["self", "teen", "family", "organization"],
    pros: [
      "الوحيد الذي يحجب التواصل والألعاب والبث والمقامرة بدقة",
      "تحكم منفصل لكل جهاز مع تقارير وتحليلات",
      "خصوصية وحماية على أعلى مستوى",
    ],
    cons: [
      "يتطلب إنشاء حساب وضبط الإعدادات",
      "أنسب لمن لديه إلمام تقني ولو بسيط",
    ],
    accent: "teal",
  },
  {
    id: "quad9",
    name: "كواد ناين",
    vendor: "Quad9",
    tagline: "درع أمني ضد المواقع الخبيثة مع خصوصية تامة",
    description:
      "خدمة غير ربحية تركز على الأمان: تحجب مواقع البرمجيات الخبيثة والتصيد الاحتيالي مع حماية قوية للخصوصية. لا تحجب المحتوى الإباحي، فهي للأمان لا للرقابة العائلية.",
    ipv4: ["9.9.9.9", "149.112.112.112"],
    ipv6: ["2620:fe::fe", "2620:fe::9"],
    doh: "https://dns.quad9.net/dns-query",
    blocks: ["malware"],
    strengths: ["malware"],
    ratings: { protection: 3, privacy: 5, speed: 4, ease: 5 },
    free: true,
    requiresAccount: false,
    customizable: false,
    goodFor: ["self", "organization"],
    pros: [
      "حماية قوية ضد الفيروسات والتصيد الاحتيالي",
      "خصوصية ممتازة (منظمة غير ربحية)",
      "إعداد فوري وبسيط",
    ],
    cons: [
      "لا يحجب المحتوى الإباحي أو الفئات العائلية",
      "مناسب للأمان أكثر من الرقابة الأسرية",
    ],
    accent: "brand",
  },
];

/** Look up a provider by id. */
export function getProvider(id: string): DnsProvider | undefined {
  return PROVIDERS.find((p) => p.id === id);
}
