import type { Device, DeviceLanguage, RouterType, WindowsVersion } from "./types";
import { ROUTER_PROFILES, type RouterProfile } from "./routers";

/**
 * Per-device DNS setup guides.
 *
 * Steps are written for a complete beginner and are provider-agnostic. The
 * `detail` text is a small template that the activation UI renders inline:
 *   - `[[IconName]]`   → the icon to look for, shown right in the sentence
 *                        (IconName must exist in the components/icon registry).
 *   - `{{primary}}` / `{{secondary}}` / `{{doh}}` → a tap-to-copy DNS value,
 *                        injected from the chosen provider at render time.
 *   - `{{192.168.1.1}}` (any other content) → a tap-to-copy literal.
 * This keeps the numbers and the icons exactly where the words mention them.
 *
 * The instructional prose is always Arabic (the product's language), but the
 * on-screen button and menu names are shown in the language the *device* is set
 * to — captured in the assessment — so the user finds the exact label they see.
 * A `Localized` value carries both variants; a plain string reads identically
 * regardless of the device language.
 *
 * Each step may also carry `screenshots` (image paths/URLs, optionally per
 * language) — an array because a single step often needs more than one shot
 * (e.g. open a menu *and* the pane it reveals). They render stacked, in order.
 * Files live under `public/guide/<device>/…` (Android is split ar/en because the
 * phone UI language differs; Windows/Mac are English-only, see orderedGuides).
 *
 * Later these move into MongoDB (editable from admin); the shape stays identical.
 */

/** Text that differs only by the device's interface language, or a shared string. */
export type Localized = string | { ar: string; en: string };

/** Resolve a `Localized` value for a device language, defaulting to Arabic. */
export function localize(text: Localized, language: DeviceLanguage = "ar"): string {
  return typeof text === "string" ? text : text[language];
}

/** Android screenshot `aN.jpg`, per phone-UI language (folders split ar/en). */
const androidShot = (n: number): Localized => ({
  ar: `/guide/android/ar/a${n}.jpg`,
  en: `/guide/android/en/a${n}.jpg`,
});

interface RawGuideStep {
  title: Localized;
  /** Template with inline `[[Icon]]` and `{{copy}}` tokens (see file header). */
  detail: Localized;
  /** Optional screenshots for this step, shown stacked; per-language when the
   * device UI differs (see `androidShot`). */
  screenshots?: Localized[];
}

/**
 * What a guide can be for. The TV isn't a `Device`: that list is also what the
 * questionnaire and saved answers accept, and nobody picks a TV there.
 */
export type GuideDevice = Device | "tv";

interface RawDeviceGuide {
  device: GuideDevice;
  /** lucide icon name (see components/icon registry). */
  icon: string;
  label: string;
  /** Rough time estimate shown to set expectations. */
  minutes: number;
  intro: Localized;
  steps: RawGuideStep[];
  troubleshooting: { q: Localized; a: Localized }[];
}

export interface GuideStep {
  title: string;
  detail: string;
  /** Resolved image paths for this step, shown stacked in order. */
  screenshots?: string[];
}

export interface DeviceGuide {
  device: GuideDevice;
  icon: string;
  label: string;
  minutes: number;
  intro: string;
  steps: GuideStep[];
  troubleshooting: { q: string; a: string }[];
  /** The device's interface language this guide was rendered for (omitted for
   * devices we never ask about, e.g. the router). */
  language?: DeviceLanguage;
  /**
   * Values the `{{token}}` copy chips in this guide resolve to (primary,
   * secondary, doh, dot, id, appUrl, …). Attached at render time because a
   * NextDNS device and the router use different DNS. Unknown tokens fall back
   * to the literal text between the braces.
   */
  values?: Record<string, string>;
  /** Marks a guide that points at the personal NextDNS profile. */
  nextDns?: boolean;
  /** One of the devices the person picked in the questionnaire (vs. every other
   * device we can also guide them through). */
  chosen?: boolean;
}

/** Every device we have a guide for, in display order (router last). */
export const ALL_DEVICES: GuideDevice[] = ["windows", "mac", "android", "iphone", "tv", "router"];

/**
 * The fix for "blocking doesn't work" on a manual-DNS device whose network has no
 * IPv6: the per-profile IPv4 pair only applies the profile to a *linked* public
 * IP, and this one-tap link links the network it's opened from. Dropped by the
 * builder when the link is unknown (see setup-guides.ts).
 */
const LINK_IP_TIP =
  "تأكّد من إدخال العناوين كما هي بالضبط. إن كانت شبكتك لا تدعم IPv6، افتح هذا الرابط مرة واحدة من نفس الشبكة لتربطها بحمايتك: {{linkIp}} (وكرّر فتحه إذا توقّف الحجب لاحقًا). وإن بقيت المشكلة تواصل معنا وسنساعدك.";

// The tail shared by every Windows flow: once the adapter list is open, reaching
// DNS through IPv4 properties is identical on Windows 7/8/10/11.
const CLASSIC_DNS_STEPS: RawGuideStep[] = [
  {
    title: "افتح خصائص الاتصال",
    detail: {
      ar: "اضغط بزر الفأرة الأيمن على اتصالك [[Wifi]] (Wi‑Fi أو Ethernet) واختر (خصائص).",
      en: "اضغط بزر الفأرة الأيمن على اتصالك [[Wifi]] (Wi‑Fi أو Ethernet) واختر (Properties).",
    },
    screenshots: ["/guide/windows/w2.jpg", "/guide/windows/w3.jpg"],
  },
  {
    title: "افتح إعدادات IPv4",
    detail: {
      ar: "من القائمة اختر (Internet Protocol Version 4 (TCP/IPv4)) ثم اضغط (خصائص) [[SquarePen]].",
      en: "من القائمة اختر (Internet Protocol Version 4 (TCP/IPv4)) ثم اضغط (Properties) [[SquarePen]].",
    },
    screenshots: ["/guide/windows/w4.jpg"],
  },
  {
    title: "أدخل عنواني الحماية",
    detail: {
      ar: "اختر (استخدم عناوين خادم DNS التالية)، ثم ضع الأساسي {{primary}} في (خادم DNS المفضّل) والاحتياطي {{secondary}} في (خادم DNS البديل).",
      en: "اختر (Use the following DNS server addresses)، ثم ضع الأساسي {{primary}} في (Preferred DNS server) والاحتياطي {{secondary}} في (Alternate DNS server) ،ثم اضغط (OK) لإغلاق نافذة IPv4.",
    },
    screenshots: ["/guide/windows/w5.jpg"],
  },
  {
    title: "احفظ",
    detail: {
      ar: "اضغط (موافق) [[Save]] ثم أغلق النوافذ. تسري الحماية فورًا على هذا الجهاز.",
      en: "اضغط (OK) [[Save]] ثم أغلق النوافذ. تسري الحماية فورًا على هذا الجهاز.",
    },
  },
];

// Troubleshooting shared by the Control-Panel flows.
const CLASSIC_ADAPTER_TROUBLESHOOTING = {
  q: "لا أجد (تغيير إعدادات المحول)؟",
  a: {
    ar: "افتح (لوحة التحكم) ← (الشبكة والإنترنت) ← (مركز الشبكة والمشاركة) ← (تغيير إعدادات المحول).",
    en: "افتح (Control Panel) → (Network and Internet) → (Network and Sharing Center) → (Change adapter settings).",
  },
};

// Windows — one flow for every version. Rather than hunt through the (version-
// specific) network settings, the user searches the taskbar for the built-in
// "View network connections" shortcut, which opens the classic adapter list on
// Windows 7/8/10/11 alike. From there the DNS flow (IPv4 properties) is identical.
const WINDOWS_GUIDE: RawDeviceGuide = {
  device: "windows",
  icon: "Monitor",
  label: "ويندوز",
  minutes: 4,
  intro:
    "",
  steps: [
    {
      title: "افتح قائمة اتصالات الشبكة",
      // "View network connections" is an English system shortcut you type into
      // Windows search whatever the interface language, so both variants match.
      detail:
        "اكتب في مربع البحث بشريط المهام (بجانب زر ابدأ) [[Search]] عبارة (View network connections)، ثم اضغط أول نتيجة لتفتح قائمة اتصالاتك.",
      screenshots: ["/guide/windows/w1.jpg"],
    },
    ...CLASSIC_DNS_STEPS,
  ],
  troubleshooting: [
    {
      q: "لا أجد مربع البحث في شريط المهام؟",
      a: "اضغط زر (ابدأ) [[Search]] واكتب (View network connections) مباشرة. أو اضغط (Win + R) واكتب (ncpa.cpl) ثم Enter — تفتح نفس القائمة على كل إصدارات ويندوز.",
    },
    CLASSIC_ADAPTER_TROUBLESHOOTING,
  ],
};

/** Windows guide, keyed by reported version. The "View network connections"
 * shortcut behaves the same on every version, so all keys share one guide; the
 * map is kept so the version option still resolves if flows diverge again. */
const WINDOWS_GUIDES: Record<WindowsVersion, RawDeviceGuide> = {
  win11: WINDOWS_GUIDE,
  win10: WINDOWS_GUIDE,
  win8: WINDOWS_GUIDE,
  win7: WINDOWS_GUIDE,
};

const RAW_GUIDES: Record<Device, RawDeviceGuide> = {
  router: {
    device: "router",
    icon: "Router",
    label: "الراوتر",
    minutes: 7,
    intro:
      "إعداد الراوتر هو الخيار الأقوى: يحمي كل جهاز متصل بالمنزل دفعة واحدة — الهواتف، الأجهزة اللوحية، التلفاز الذكي، وكل شيء.",
    steps: [
      {
        title: "افتح إعدادات الراوتر",
        detail:
          "افتح المتصفح [[Globe]] واكتب عنوان الراوتر {{192.168.1.1}} في شريط العنوان (أو 192.168.0.1). ستجده مكتوبًا على ملصق أسفل الراوتر.",
      },
      {
        title: "سجّل الدخول",
        detail:
          "أدخل اسم المستخدم وكلمة المرور. إن لم تغيّرهما من قبل، فهما مكتوبان على ملصق الراوتر (غالبًا admin / admin).",
      },
      {
        title: "ابحث عن إعدادات DNS",
        detail:
          "ادخل إلى قسم الإنترنت أو WAN أو (الإعدادات المتقدمة) [[Settings]]، وابحث عن خانة DNS. قد تكون تحت اسم (خوادم DNS) أو (DNS Servers).",
      },
      {
        title: "أدخل عنواني الحماية",
        detail:
          "استبدل الأرقام الموجودة: ضع الأساسي {{primary}} في الخانة الأولى (Primary DNS)، والاحتياطي {{secondary}} في الثانية (Secondary DNS).",
      },
      {
        title: "احفظ وأعد التشغيل",
        detail:
          "احفظ الإعدادات [[Save]]، ثم أعد تشغيل الراوتر لتسري الحماية على كل الأجهزة. قد يفصل الإنترنت لدقيقة — هذا طبيعي.",
      },
    ],
    troubleshooting: [
      {
        q: "لا أعرف عنوان الراوتر؟",
        a: "انظر إلى الملصق أسفل الراوتر أو خلفه — ستجد عنوان الدخول واسم المستخدم وكلمة المرور مكتوبة عليه.",
      },
      {
        q: "لا أجد خانة DNS؟",
        a: "تختلف القوائم بين الأجهزة. جرّب البحث في (الإعدادات المتقدمة) أو (الشبكة) أو (WAN). إن لم تجدها، اطلب مساعدتنا وسنتولّى الأمر عنك.",
      },
    ],
  },
  windows: WINDOWS_GUIDE,
  mac: {
    device: "mac",
    icon: "Laptop",
    label: "ماك",
    minutes: 4,
    intro: "سنضيف عنواني الحماية إلى إعدادات الشبكة في نظام ماك.",
    steps: [
      {
        title: "افتح إعدادات النظام",
        detail: {
          ar: "من قائمة أبل  اختر (إعدادات النظام) [[Settings]]، ثم (الشبكة).",
          en: "من قائمة أبل  اختر (System Settings) [[Settings]]، ثم (Network).",
        },
        screenshots: ["/guide/mac/m1.jpg", "/guide/mac/m2.jpg"],
      },
      {
        title: "افتح تفاصيل الاتصال",
        detail: {
          ar: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط (تفاصيل…).",
          en: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط (Details…).",
        },
        screenshots: ["/guide/mac/m3.jpg"],
      },
      {
        title: "اذهب إلى DNS",
        detail: "من القائمة الجانبية اختر (DNS) [[Globe]].",
        screenshots: ["/guide/mac/m4.jpg"],
      },
      {
        title: "أضف عنواني الحماية",
        detail:
          "اضغط زر + [[Plus]] وأضف الأساسي {{primary}}، ثم + مرة أخرى وأضف الاحتياطي {{secondary}}. احذف أي عناوين قديمة.",
        screenshots: ["/guide/mac/m5.jpg"],
      },
      {
        title: "موافق ثم تطبيق",
        detail: {
          ar: "اضغط (موافق) [[Save]] ثم (تطبيق). الحماية الآن فعّالة.",
          en: "اضغط (OK) [[Save]] ثم (Apply). الحماية الآن فعّالة.",
        },
        screenshots: ["/guide/mac/m6.jpg"],
      },
    ],
    troubleshooting: [
      {
        q: "الأرقام لم تُحفظ؟",
        a: {
          ar: "تأكد من الضغط على (موافق) ثم (تطبيق). إن بقيت المشكلة، أعد تشغيل الـWi‑Fi (أطفئه وشغّله).",
          en: "تأكد من الضغط على (OK) ثم (Apply). إن بقيت المشكلة، أعد تشغيل الـWi‑Fi (أطفئه وشغّله).",
        },
      },
    ],
  },
  android: {
    device: "android",
    icon: "Smartphone",
    label: "أندرويد",
    minutes: 3,
    intro:
      "أسهل طريقة على أندرويد هي (DNS الخاص) التي تحمي الجهاز على أي شبكة — Wi‑Fi أو بيانات.",
    steps: [
      {
        title: "ابحث عن DNS",
        detail: {
          ar: "افتح (الإعدادات) [[Settings]]، اكتب (DNS) في خانة البحث بالأعلى [[Search]]، ثم اضغط أول نتيجة: (DNS الخاص).",
          en: "افتح (Settings) [[Settings]]، اكتب (DNS) في خانة البحث بالأعلى [[Search]]، ثم اضغط أول نتيجة: (Private DNS).",
        },
        screenshots: [androidShot(1), androidShot(2), androidShot(3)],
      },
      {
        title: "افتح (DNS الخاص)",
        detail: {
          ar: "اضغط على (DNS الخاص) لفتح خياراته.",
          en: "اضغط على (Private DNS) لفتح خياراته.",
        },
        screenshots: [androidShot(4)],
      },
      {
        title: "الصق عنوان الحماية",
        detail: {
          ar: "اختر (اسم مضيف موفّر DNS الخاص)، ثم الصق هذا العنوان: {{doh}}",
          en: "اختر (Private DNS provider hostname)، ثم الصق هذا العنوان: {{doh}}",
        },
        screenshots: [androidShot(5)],
      },
      {
        title: "احفظ",
        detail: {
          ar: "اضغط (حفظ) [[Save]]. الحماية تعمل الآن على كل الشبكات.",
          en: "اضغط (Save) [[Save]]. الحماية تعمل الآن على كل الشبكات.",
        },
      },
    ],
    troubleshooting: [
      {
        q: "لا يوجد خيار DNS الخاص؟",
        a: {
          ar: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، يمكنك بدلًا من ذلك تغيير (DNS) يدويًا في إعدادات شبكة الـWi‑Fi.",
          en: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، يمكنك بدلًا من ذلك تغيير (DNS) يدويًا في إعدادات شبكة الـWi‑Fi.",
        },
      },
    ],
  },
  iphone: {
    device: "iphone",
    icon: "TabletSmartphone",
    label: "آيفون / آيباد",
    minutes: 3,
    intro: "سنغيّر إعدادات DNS لشبكة الـWi‑Fi على جهاز أبل.",
    steps: [
      {
        title: "افتح إعدادات الواي‑فاي",
        detail: {
          ar: "اذهب إلى (الإعدادات) [[Settings]] → (Wi‑Fi) [[Wifi]].",
          en: "اذهب إلى (Settings) [[Settings]] → (Wi‑Fi) [[Wifi]].",
        },
      },
      {
        title: "افتح تفاصيل الشبكة",
        detail:
          "اضغط على أيقونة المعلومات [[Info]] بجانب اسم الشبكة المتصل بها.",
      },
      {
        title: "اذهب إلى ضبط DNS",
        detail: {
          ar: "انزل واختر (ضبط DNS) [[Globe]]، ثم بدّله إلى (يدوي).",
          en: "انزل واختر (Configure DNS) [[Globe]]، ثم بدّله إلى (Manual).",
        },
      },
      {
        title: "أضف عنواني الحماية",
        detail: {
          ar: "احذف العناوين الموجودة، ثم اضغط (إضافة خادم) [[Plus]] وأضف الأساسي {{primary}}، وكرّر للاحتياطي {{secondary}}.",
          en: "احذف العناوين الموجودة، ثم اضغط (Add Server) [[Plus]] وأضف الأساسي {{primary}}، وكرّر للاحتياطي {{secondary}}.",
        },
      },
      {
        title: "احفظ",
        detail: {
          ar: "اضغط (حفظ) [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
          en: "اضغط (Save) [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
        },
      },
    ],
    troubleshooting: [
      {
        q: "الحماية تتوقف خارج المنزل؟",
        a: "إعداد الـWi‑Fi يخص كل شبكة على حدة. لحماية دائمة على بيانات الجوّال أيضًا، يمكن استخدام ملف تعريف (Profile) — اطلب مساعدتنا وسنرشدك.",
      },
    ],
  },
};

/* ── NextDNS device guides ─────────────────────────────────────────
 * When a person has a personal NextDNS profile, their individual devices point
 * at it (the router does not — see orderedGuides). Every device binds manually,
 * with NO app: Windows/Mac/iPhone enter the profile's DNS addresses directly
 * (the dedicated IPv6 pair {{primary6}}/{{secondary6}} is what applies the
 * profile), and Android uses Private DNS (DoT hostname {{dot}}). */

// Mac on a personal NextDNS profile — manual DNS, NO app. Same Wi‑Fi/network
// flow as the regular Mac guide, but the DNS list also gets the profile's
// dedicated IPv6 pair — those two addresses are what actually apply the chosen
// blocking (the generic IPv4 alone does not bind the personal profile).
const NEXTDNS_MAC_GUIDE: RawDeviceGuide = {
  device: "mac",
  icon: "Laptop",
  label: "ماك",
  minutes: 4,
  intro: "",
  steps: [
    {
      title: "افتح إعدادات الشبكة",
      detail: {
        ar: "من قائمة أبل  اختر (إعدادات النظام) [[Settings]]، ثم (الشبكة).",
        en: "من قائمة أبل  اختر (System Settings) [[Settings]]، ثم (Network).",
      },
      screenshots: ["/guide/mac/m1.jpg", "/guide/mac/m2.jpg"],
    },
    {
      title: "افتح تفاصيل الاتصال",
      detail: {
        ar: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط (تفاصيل…).",
        en: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط (Details…).",
      },
      screenshots: ["/guide/mac/m3.jpg"],
    },
    {
      title: "اذهب إلى DNS",
      detail: "من القائمة الجانبية اختر (DNS) [[Globe]].",
      screenshots: ["/guide/mac/m4.jpg"],
    },
    {
      title: "أضف عناوين الحماية",
      detail:
        "احذف أي عناوين قديمة، ثم اضغط زر + [[Plus]] وأضف: {{primary}} و{{secondary}} و{{primary6}} و{{secondary6}}.",
      screenshots: ["/guide/mac/m5.jpg"],
    },
    {
      title: "احفظ",
      detail: {
        ar: "اضغط (موافق) [[Save]] ثم (تطبيق). الحماية الآن فعّالة على هذا الجهاز.",
        en: "اضغط (OK) [[Save]] ثم (Apply). الحماية الآن فعّالة على هذا الجهاز.",
      },
      screenshots: ["/guide/mac/m6.jpg"],
    },
  ],
  troubleshooting: [
    {
      q: "الحجب لا يعمل؟",
      a: LINK_IP_TIP,
    },
  ],
};

const NEXTDNS_ANDROID_GUIDE: RawDeviceGuide = {
  device: "android",
  icon: "Smartphone",
  label: "أندرويد",
  minutes: 3,
  intro:
    "",
  steps: [
    {
      title: "ابحث عن DNS",
      detail: {
        ar: "افتح (الإعدادات) [[Settings]]، اكتب (DNS) في خانة البحث بالأعلى [[Search]]، ثم اضغط أول نتيجة: (DNS الخاص).",
        en: "افتح (Settings) [[Settings]]، اكتب (DNS) في خانة البحث بالأعلى [[Search]]، ثم اضغط أول نتيجة: (Private DNS).",
      },
      screenshots: [androidShot(1), androidShot(2), androidShot(3)],
    },
    {
      title: "افتح (DNS الخاص)",
      detail: {
        ar: "اضغط على (DNS الخاص) لفتح خياراته.",
        en: "اضغط على (Private DNS) لفتح خياراته.",
      },
      screenshots: [androidShot(4)],
    },
    {
      title: "الصق اسم المضيف",
      detail: {
        ar: "اختر (اسم مضيف موفّر DNS الخاص)، ثم الصق هذا العنوان: {{dot}}",
        en: "اختر (Private DNS provider hostname)، ثم الصق هذا العنوان: {{dot}}",
      },
      screenshots: [androidShot(5)],
    },
    {
      title: "احفظ",
      detail: {
        ar: "اضغط (حفظ) [[Save]]. حمايتك المخصّصة تعمل الآن على هذا الجهاز.",
        en: "اضغط (Save) [[Save]]. حمايتك المخصّصة تعمل الآن على هذا الجهاز.",
      },
    },
  ],
  troubleshooting: [
    {
      q: "لا يوجد خيار DNS الخاص؟",
      a: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، فالأفضل ضبط الحماية من الراوتر ليشمل المنزل كله — أو تواصل معنا وسنساعدك.",
    },
  ],
};

// iPhone / iPad on a personal NextDNS profile — manual Wi‑Fi DNS, NO app. The
// DNS list also gets the profile's dedicated IPv6 pair, which is what applies
// the chosen blocking (the generic IPv4 alone does not bind the profile).
const NEXTDNS_IPHONE_GUIDE: RawDeviceGuide = {
  device: "iphone",
  icon: "TabletSmartphone",
  label: "آيفون / آيباد",
  minutes: 4,
  intro: "",
  steps: [
    {
      title: "افتح إعدادات الواي‑فاي",
      detail: {
        ar: "اذهب إلى (الإعدادات) [[Settings]] → (Wi‑Fi) [[Wifi]].",
        en: "اذهب إلى (Settings) [[Settings]] → (Wi‑Fi) [[Wifi]].",
      },
    },
    {
      title: "افتح تفاصيل الشبكة",
      detail:
        "اضغط على أيقونة المعلومات [[Info]] بجانب اسم الشبكة المتصل بها.",
    },
    {
      title: "اذهب إلى ضبط DNS",
      detail: {
        ar: "انزل واختر (ضبط DNS) [[Globe]]، ثم بدّله إلى (يدوي).",
        en: "انزل واختر (Configure DNS) [[Globe]]، ثم بدّله إلى (Manual).",
      },
    },
    {
      title: "أضف عناوين الحماية",
      detail: {
        ar: "احذف أي عناوين موجودة، ثم اضغط (إضافة خادم) [[Plus]] وأضف: {{primary}} و{{secondary}} و{{primary6}} و{{secondary6}}.",
        en: "احذف أي عناوين موجودة، ثم اضغط (Add Server) [[Plus]] وأضف: {{primary}} و{{secondary}} و{{primary6}} و{{secondary6}}.",
      },
    },
    {
      title: "احفظ",
      detail: {
        ar: "اضغط (حفظ) [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
        en: "اضغط (Save) [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
      },
    },
  ],
  troubleshooting: [
    {
      q: "الحجب لا يعمل؟",
      a: LINK_IP_TIP,
    },
    {
      q: "الحماية تتوقف خارج المنزل؟",
      a: "إعداد الـWi‑Fi يخص كل شبكة على حدة. لحماية دائمة على بيانات الجوّال أيضًا، تواصل معنا وسنرشدك.",
    },
  ],
};

// NOTE: there is deliberately no NextDNS router guide. The router can't bind a
// personal NextDNS profile without the dedicated IPv6 pair, and Egyptian home
// networks rarely support IPv6 — so the router always uses the IPv4-only family
// resolver instead (see routerGuideFor / orderedGuides). Personal devices below
// still bind to the profile: Mac/iPhone via the IPv6 pair, Android via DoT.
const NEXTDNS_GUIDES: Partial<Record<Device, RawDeviceGuide>> = {
  // Windows is handled by nextDnsWindowsGuide() (manual DNS, version-aware) — see
  // orderedGuides. Every device here binds to the personal profile with manual
  // DNS only — no NextDNS app anywhere. Mac/iPhone enter the DNS list (IPv4 + the
  // dedicated IPv6 pair, which carries the معرف); Android uses Private DNS (DoT
  // hostname, which also carries the معرف).
  mac: NEXTDNS_MAC_GUIDE,
  android: NEXTDNS_ANDROID_GUIDE,
  iphone: NEXTDNS_IPHONE_GUIDE,
};

/**
 * Windows on a personal NextDNS profile — WITHOUT the app. It reuses the exact
 * manual-DNS flow of the matching Windows version (so every variation and both
 * interface languages are covered, just like other providers), fills the IPv4
 * fields with NextDNS's numbers, and adds the profile's dedicated IPv6 pair —
 * which is what actually binds the device to the person's profile (no app, no
 * account, no IP-linking).
 */
function nextDnsWindowsGuide(version: WindowsVersion): RawDeviceGuide {
  const base = WINDOWS_GUIDES[version];
  const steps = [...base.steps];
  const saveStep = steps.pop() as RawGuideStep; // the classic flow's "save" step

  // Every version now reaches DNS through the classic adapter properties, so the
  // IPv6 pair is added the same way — via the IPv6 protocol's properties.
  const ipv6Step: RawGuideStep = {
    title: "أضف عنواني الحماية (IPv6)",
    detail: {
      ar: "اضغط (موافق) لإغلاق نافذة IPv4، ثم اختر (Internet Protocol Version 6 (TCP/IPv6)) واضغط (خصائص) [[SquarePen]]، واختر (استخدم عناوين خادم DNS التالية) وضع {{primary6}} و{{secondary6}}.",
      en: "ثم اختر (Internet Protocol Version 6 (TCP/IPv6)) واضغط (Properties) [[SquarePen]]، واختر (Use the following DNS server addresses) وضع {{primary6}} و{{secondary6}}.",
    },
    screenshots: ["/guide/windows/w6.jpg", "/guide/windows/w7.jpg"],
  };

  return {
    ...base,
    label: `${base.label}`,
    minutes: base.minutes + 1,
    intro: "سنضبط DNS لهذا الجهاز يدويًا من إعدادات الشبكة.",
    steps: [...steps, ipv6Step, saveStep],
    troubleshooting: [
      ...base.troubleshooting,
      {
        q: "الحجب لا يعمل؟",
        a: LINK_IP_TIP,
      },
    ],
  };
}

/**
 * TVs take plain IPv4 addresses only, and a personal profile over plain IPv4 works
 * only while the home's public IP is linked to it. Home IPs change by themselves, and
 * then nothing at all would be blocked, silently. So, like the router, the TV gets the
 * family resolver ({{primary}}/{{secondary}}), which needs no linking; the profile's own
 * addresses ({{profile1}}/{{profile2}}) are an option in the tips, with that limit said.
 *
 * Every step says which make it's for: the website shows no step titles.
 * Menu paths: Samsung and LG support pages, Google TV from DNS providers' guides.
 */
const TV_GUIDE: RawDeviceGuide = {
  device: "tv",
  icon: "Tv",
  label: "التلفزيون",
  minutes: 5,
  intro:
    "هذه الخطوات تحجب المواقع الإباحية والضارة على التلفزيون. لا تشمل التطبيقات والمواقع الأخرى التي اخترت حجبها، ولا ما يُعرض داخل تطبيقات مثل YouTube. " +
    "ولو ضبطت الراوتر، فالأغلب أن التلفزيون المتصل به مشمول ولا يحتاج هذه الخطوات.",
  steps: [
    {
      title: "جهّز التلفزيون",
      detail:
        "وصّل التلفزيون بواي فاي البيت [[Wifi]]، ثم اعرف نوعه: سامسونج، أو LG، أو تلفزيون يعمل بنظام Google TV أو Android TV. لكل نوع خطوة، فنفّذ خطوة نوعك فقط. أسماء القوائم تختلف قليلًا من موديل لآخر.",
    },
    {
      title: "تلفزيون سامسونج",
      detail:
        "لتلفزيون سامسونج فقط: افتح (Settings) [[Settings]] ثم (All Settings) ثم (Connection) ثم (Network) ثم (Network Status) ثم (IP Settings) ثم (DNS Setting)، واختر (Enter manually). اكتب {{primary}} واضغط (OK). في موديلات أخرى تجد (Network) داخل (General).",
    },
    {
      title: "تلفزيون LG",
      detail:
        "لتلفزيون LG فقط: افتح (Settings) [[Settings]] ثم (All Settings) ثم (General) ثم (Network) ثم (Wi-Fi Connection)، واختر (Advanced Wi-Fi Settings) ثم (Edit). ألغِ علامة (Set Automatically)، واكتب {{primary}} في خانة DNS، ثم احفظ. في الموديلات الأقدم تجد (Network) أو (Connection) داخل (All Settings) مباشرة.",
    },
    {
      title: "تلفزيون Google TV أو Android TV",
      detail:
        "لتلفزيون Google TV أو Android TV فقط: افتح (Settings) [[Settings]] ثم (Network & Internet)، واختر شبكتك [[Wifi]] ثم (IP settings) ثم (Static). اترك باقي الخانات كما هي، واكتب {{primary}} في (DNS 1) و{{secondary}} في (DNS 2).",
    },
    {
      title: "تأكد أنها تعمل",
      detail:
        "افتح متصفح الإنترنت على التلفزيون [[Globe]] واكتب {{nudity.testcategory.com}}. هذه صفحة اختبار: لو لم تفتح وباقي المواقع تفتح، فالحجب يعمل. ولو لم تجد متصفحًا، تأكد فقط أن الرقم محفوظ.",
    },
  ],
  troubleshooting: [
    {
      q: "لا أجد هذه القوائم؟",
      a: "ابحث في الإعدادات عن الشبكة أو (Network) ثم عن (DNS). بعض التلفزيونات لا تسمح بتغييره، وعندها اضبط الراوتر ليشمل التلفزيون، أو تواصل معنا وسنساعدك.",
    },
    {
      q: "انقطع الإنترنت عن التلفزيون؟",
      a: "ارجع إلى نفس القائمة وأعد الخيار التلقائي: (Obtain automatically) في سامسونج، أو (Set Automatically) في LG، أو (DHCP) في Google TV. بعدها أعد المحاولة، وتأكد من كتابة الرقم كما هو.",
    },
    {
      q: "أريد أن يحجب التلفزيون كل ما اخترته؟",
      a: "ممكن، بشرط: اكتب {{profile1}} بدل العنوان الأول و{{profile2}} بدل الثاني إن وُجدت خانته، ثم افتح هذا الرابط مرة واحدة من موبايل متصل بواي فاي البيت نفسه: {{linkIp}}. عنوان الإنترنت في البيت قد يتغيّر من نفسه، وعندها يتوقف الحجب على التلفزيون كله حتى تفتح الرابط من جديد. لو لا تريد متابعة ذلك، فعنوانا الخطوات أنسب.",
    },
  ],
};

/* ── Per-ISP router guides ─────────────────────────────────────────
 * The three Egyptian providers ship different routers with different admin
 * panels, so the router guide is built from the chosen provider's profile
 * (gateway, default login, where DNS lives, typical models).
 *
 * The router ALWAYS uses the family resolver's IPv4 pair (Cloudflare for
 * Families — {{primary}}/{{secondary}}), never a personal NextDNS profile: that
 * profile binds through a dedicated IPv6 pair, and Egyptian home networks rarely
 * support IPv6. So the router is a whole-home *extra layer* that filters the
 * harmful/adult content for everyone — the advanced customized options stay on
 * the personal devices' NextDNS. The intro says this plainly for non-techies. */
function routerGuideFor(profile: RouterProfile): RawDeviceGuide {
  return {
    device: "router",
    icon: "Router",
    label: `راوتر ${profile.label}`,
    minutes: 6,
    intro:
      `إعداد راوتر ${profile.label} يحمي المنزل كله دفعة واحدة: كل هاتف وتلفاز وجهاز يتصل بالإنترنت, حتى أجهزة الضيوف والأطفال التي لا تُعدّها بنفسك. إنها طبقة أمان إضافية مهمة لحماية العائلة والبيت بالكامل. ` +
      `ملاحظة بسيطة: حماية الراوتر تحجب المحتوى الضار والإباحي للجميع، لكنها لا تشمل الخيارات المتقدمة المخصّصة (مثل حجب تطبيق بعينه أو قائمة مواقع خاصة) تلك تبقى مفعّلة على أجهزتك الشخصية. لذلك الأفضل تفعيل الاثنين معًا: الراوتر يغطّي المنزل، وأجهزتك تحصل على الحماية المخصّصة الكاملة.`,
    steps: [
      {
        title: "افتح إعدادات الراوتر",
        detail: `افتح المتصفح [[Globe]] واكتب عنوان الراوتر {{${profile.gateway}}} في شريط العنوان (أو ${profile.gatewayAlt}). ستجده أيضًا مكتوبًا على ملصق أسفل الراوتر.`,
      },
      {
        title: "سجّل الدخول",
        detail: `أدخل اسم المستخدم وكلمة المرور. ${profile.login}`,
      },
      {
        title: "ابحث عن إعدادات DNS",
        detail: `${profile.dnsLocation} [[Settings]]`,
      },
      {
        title: "أدخل عنواني الحماية",
        detail:
          "استبدل الأرقام الموجودة: ضع الأساسي {{primary}} في الخانة الأولى (Primary DNS)، والاحتياطي {{secondary}} في الثانية (Secondary DNS).",
      },
      {
        title: "احفظ وأعد التشغيل",
        detail:
          "احفظ الإعدادات [[Save]]، ثم أعد تشغيل الراوتر لتسري الحماية على كل الأجهزة. قد يفصل الإنترنت لدقيقة — هذا طبيعي.",
      },
    ],
    troubleshooting: [
      {
        q: "لا تفتح صفحة الراوتر؟",
        a: `تأكد أنك متصل بشبكة الراوتر، ثم جرّب ${profile.gateway} أو ${profile.gatewayAlt} في المتصفح. العنوان الصحيح مكتوب على ملصق أسفل الراوتر.`,
      },
      {
        q: "لا أجد خانة DNS؟",
        a: `تختلف القوائم قليلًا بين إصدارات راوتر ${profile.label}. جرّب البحث في (Advanced) أو (Network / WAN) أو (DHCP). إن لم تجدها، اطلب مساعدتنا وسنتولّى الأمر عنك.`,
      },
      {
        q: "هل حماية الراوتر تكفي وحدها؟",
        a: "حماية الراوتر تغطّي المنزل كله وتحجب المحتوى الضار والإباحي للجميع — طبقة أساسية ومهمة. لكن الخيارات المخصّصة المتقدمة (حجب تطبيقات بعينها، قوائم مواقع خاصة) تعمل على أجهزتك الشخصية. فعّل الاثنين معًا لأقوى حماية.",
      },
    ],
  };
}

/** Flatten a raw guide's `Localized` fields into plain strings for one language. */
function resolveGuide(raw: RawDeviceGuide, language?: DeviceLanguage): DeviceGuide {
  const lang = language ?? "ar";
  return {
    device: raw.device,
    icon: raw.icon,
    label: raw.label,
    minutes: raw.minutes,
    intro: localize(raw.intro, lang),
    steps: raw.steps.map((s) => ({
      title: localize(s.title, lang),
      detail: localize(s.detail, lang),
      ...(s.screenshots
        ? { screenshots: s.screenshots.map((shot) => localize(shot, lang)) }
        : {}),
    })),
    troubleshooting: raw.troubleshooting.map((t) => ({
      q: localize(t.q, lang),
      a: localize(t.a, lang),
    })),
    ...(language ? { language } : {}),
  };
}

/**
 * Order devices for display: personal devices first, router last. The router is
 * the whole-home extra layer, so it's shown as the final step after the person
 * has set up their own devices.
 * Each guide is rendered in the interface language chosen for that device; the
 * router has no language (it's the home Wi‑Fi and we never ask), so it stays Arabic.
 * The Windows guide additionally depends on the reported Windows version.
 */
export function orderedGuides(
  devices: GuideDevice[],
  languages?: Partial<Record<Device, DeviceLanguage>>,
  options?: {
    windowsVersion?: WindowsVersion;
    routerType?: RouterType;
    nextDnsDevices?: Device[];
  },
): DeviceGuide[] {
  const order = ALL_DEVICES;
  const nextDnsSet = new Set(options?.nextDnsDevices ?? []);
  // Windows and Mac are used in English here, so their guides always render with
  // the English button names (the English guide is the original); other devices
  // use the language the person chose.
  const langFor = (d: Device): DeviceLanguage | undefined =>
    d === "windows" || d === "mac" ? "en" : languages?.[d];
  const routerProfile = options?.routerType
    ? ROUTER_PROFILES[options.routerType]
    : undefined;
  return order
    .filter((d) => devices.includes(d))
    .map((d) => {
      // The router always uses the ISP-tailored, IPv4-only family resolver
      // (Cloudflare for Families) — never a personal NextDNS profile, which needs
      // the IPv6 that Egyptian home networks rarely have. It's a whole-home extra
      // layer, language-agnostic, and never carries the nextDns flag.
      if (d === "router") {
        const raw = routerProfile ? routerGuideFor(routerProfile) : RAW_GUIDES.router;
        return resolveGuide(raw);
      }
      if (d === "tv") return resolveGuide(TV_GUIDE);
      // On a personal profile the individual devices bind to it (Android via the
      // DoT hostname, Windows/Mac/iPhone via the dedicated IPv6 pair); see caller.
      if (nextDnsSet.has(d)) {
        // Windows uses the manual-DNS flow (no app), version-aware; other devices
        // use their dedicated NextDNS guide.
        const nd =
          d === "windows"
            ? nextDnsWindowsGuide(options?.windowsVersion ?? "win11")
            : NEXTDNS_GUIDES[d];
        if (nd) return { ...resolveGuide(nd, langFor(d)), nextDns: true };
      }
      const raw =
        d === "windows"
          ? WINDOWS_GUIDES[options?.windowsVersion ?? "win11"]
          : RAW_GUIDES[d];
      return resolveGuide(raw, langFor(d));
    });
}
