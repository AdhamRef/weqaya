import type { Device, DeviceLanguage, WindowsVersion } from "./types";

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
 * Each step may also carry a `screenshot` (image path/URL, optionally per
 * language) — none are set yet; the field is ready to fill in later.
 *
 * Later these move into MongoDB (editable from admin); the shape stays identical.
 */

/** Text that differs only by the device's interface language, or a shared string. */
export type Localized = string | { ar: string; en: string };

/** Resolve a `Localized` value for a device language, defaulting to Arabic. */
export function localize(text: Localized, language: DeviceLanguage = "ar"): string {
  return typeof text === "string" ? text : text[language];
}

interface RawGuideStep {
  title: Localized;
  /** Template with inline `[[Icon]]` and `{{copy}}` tokens (see file header). */
  detail: Localized;
  /** Optional screenshot for this step; per-language when the UI differs. */
  screenshot?: Localized;
}

interface RawDeviceGuide {
  device: Device;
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
  screenshot?: string;
}

export interface DeviceGuide {
  device: Device;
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
}

// Windows 11 — the modern Settings-app flow.
const WINDOWS_11_GUIDE: RawDeviceGuide = {
  device: "windows",
  icon: "Monitor",
  label: "ويندوز 11",
  minutes: 4,
  intro: "سنغيّر إعدادات DNS في ويندوز 11 عبر تطبيق الإعدادات لحماية هذا الجهاز.",
  steps: [
    {
      title: "افتح إعدادات الشبكة",
      detail: {
        ar: "اضغط على أيقونة الشبكة [[Wifi]] في شريط المهام (بجانب الساعة)، ثم اختر «إعدادات الشبكة والإنترنت».",
        en: "اضغط على أيقونة الشبكة [[Wifi]] في شريط المهام (بجانب الساعة)، ثم اختر «Network & internet settings».",
      },
    },
    {
      title: "افتح خصائص الاتصال",
      detail: {
        ar: "اختر اتصالك [[Wifi]] (Wi‑Fi أو Ethernet)، ثم انزل إلى «تعيين خادم DNS» واضغط «تحرير» [[SquarePen]].",
        en: "اختر اتصالك [[Wifi]] (Wi‑Fi أو Ethernet)، ثم انزل إلى «DNS server assignment» واضغط «Edit» [[SquarePen]].",
      },
    },
    {
      title: "اختر الوضع اليدوي",
      detail: {
        ar: "بدّل الخيار من «تلقائي» إلى «يدوي»، ثم فعّل «IPv4».",
        en: "بدّل الخيار من «Automatic (DHCP)» إلى «Manual»، ثم فعّل «IPv4».",
      },
    },
    {
      title: "أدخل عنواني الحماية",
      detail: {
        ar: "ضع العنوان الأساسي {{primary}} في خانة «DNS المفضّل»، والاحتياطي {{secondary}} في خانة «DNS البديل».",
        en: "ضع العنوان الأساسي {{primary}} في خانة «Preferred DNS»، والاحتياطي {{secondary}} في خانة «Alternate DNS».",
      },
    },
    {
      title: "احفظ",
      detail: {
        ar: "اضغط «حفظ» [[Save]]. تسري الحماية فورًا على هذا الجهاز.",
        en: "اضغط «Save» [[Save]]. تسري الحماية فورًا على هذا الجهاز.",
      },
    },
  ],
  troubleshooting: [
    {
      q: "لا أجد «تعيين خادم DNS»؟",
      a: {
        ar: "مرّر لأسفل داخل صفحة الاتصال حتى تجد «تعيين خادم DNS» بجانب زر «تحرير». إن كان جهازك ويندوز 10 فالخطوات تختلف — أعد الاختبار واختر ويندوز 10.",
        en: "مرّر لأسفل داخل صفحة الاتصال حتى تجد «DNS server assignment» بجانب زر «Edit». إن كان جهازك ويندوز 10 فالخطوات تختلف — أعد الاختبار واختر ويندوز 10.",
      },
    },
  ],
};

// The tail shared by every classic Control-Panel flow (Windows 7/8/10): once the
// adapter list is open, reaching DNS through IPv4 properties is identical.
const CLASSIC_DNS_STEPS: RawGuideStep[] = [
  {
    title: "افتح خصائص الاتصال",
    detail: {
      ar: "اضغط بزر الفأرة الأيمن على اتصالك [[Wifi]] (Wi‑Fi أو Ethernet) واختر «خصائص».",
      en: "اضغط بزر الفأرة الأيمن على اتصالك [[Wifi]] (Wi‑Fi أو Ethernet) واختر «Properties».",
    },
  },
  {
    title: "افتح إعدادات IPv4",
    detail: {
      ar: "من القائمة اختر «Internet Protocol Version 4 (TCP/IPv4)» ثم اضغط «خصائص» [[SquarePen]].",
      en: "من القائمة اختر «Internet Protocol Version 4 (TCP/IPv4)» ثم اضغط «Properties» [[SquarePen]].",
    },
  },
  {
    title: "أدخل عنواني الحماية",
    detail: {
      ar: "اختر «استخدم عناوين خادم DNS التالية»، ثم ضع الأساسي {{primary}} في «خادم DNS المفضّل» والاحتياطي {{secondary}} في «خادم DNS البديل».",
      en: "اختر «Use the following DNS server addresses»، ثم ضع الأساسي {{primary}} في «Preferred DNS server» والاحتياطي {{secondary}} في «Alternate DNS server».",
    },
  },
  {
    title: "احفظ",
    detail: {
      ar: "اضغط «موافق» [[Save]] ثم أغلق النوافذ. تسري الحماية فورًا على هذا الجهاز.",
      en: "اضغط «OK» [[Save]] ثم أغلق النوافذ. تسري الحماية فورًا على هذا الجهاز.",
    },
  },
];

// Troubleshooting shared by the Control-Panel flows.
const CLASSIC_ADAPTER_TROUBLESHOOTING = {
  q: "لا أجد «تغيير إعدادات المحول»؟",
  a: {
    ar: "افتح «لوحة التحكم» ← «الشبكة والإنترنت» ← «مركز الشبكة والمشاركة» ← «تغيير إعدادات المحول».",
    en: "افتح «Control Panel» → «Network and Internet» → «Network and Sharing Center» → «Change adapter settings».",
  },
};

// Windows 10 — reaches the adapter list from the modern network icon, then the
// classic properties flow.
const WINDOWS_10_GUIDE: RawDeviceGuide = {
  device: "windows",
  icon: "Monitor",
  label: "ويندوز 10",
  minutes: 5,
  intro:
    "في ويندوز 10 نضبط DNS من خصائص المحول عبر لوحة التحكم لحماية هذا الجهاز.",
  steps: [
    {
      title: "افتح إعدادات الشبكة",
      detail: {
        ar: "اضغط بزر الفأرة الأيمن على أيقونة الشبكة [[Wifi]] في شريط المهام، ثم اختر «فتح إعدادات الشبكة والإنترنت».",
        en: "اضغط بزر الفأرة الأيمن على أيقونة الشبكة [[Wifi]] في شريط المهام، ثم اختر «Open Network & Internet settings».",
      },
    },
    {
      title: "افتح خيارات المحول",
      detail: {
        ar: "انزل إلى الأسفل واضغط «تغيير خيارات المحول» [[Network]].",
        en: "انزل إلى الأسفل واضغط «Change adapter options» [[Network]].",
      },
    },
    ...CLASSIC_DNS_STEPS,
  ],
  troubleshooting: [
    {
      q: "لا أجد «تغيير خيارات المحول»؟",
      a: {
        ar: "افتح «لوحة التحكم» ← «الشبكة والإنترنت» ← «مركز الشبكة والمشاركة» ← «تغيير إعدادات المحول».",
        en: "افتح «Control Panel» → «Network and Internet» → «Network and Sharing Center» → «Change adapter settings».",
      },
    },
  ],
};

// Windows 8 / 8.1 — Control Panel from the Win+X menu, then the classic flow.
const WINDOWS_8_GUIDE: RawDeviceGuide = {
  device: "windows",
  icon: "Monitor",
  label: "ويندوز 8 / 8.1",
  minutes: 5,
  intro:
    "في ويندوز 8 و8.1 نضبط DNS من خصائص المحول عبر لوحة التحكم لحماية هذا الجهاز.",
  steps: [
    {
      title: "افتح مركز الشبكة والمشاركة",
      detail: {
        ar: "اضغط «Win + X» واختر «لوحة التحكم»، ثم «الشبكة والإنترنت» ← «مركز الشبكة والمشاركة» [[Network]].",
        en: "اضغط «Win + X» واختر «Control Panel»، ثم «Network and Internet» → «Network and Sharing Center» [[Network]].",
      },
    },
    {
      title: "افتح إعدادات المحول",
      detail: {
        ar: "من القائمة الجانبية اضغط «تغيير إعدادات المحول» [[Network]].",
        en: "من القائمة الجانبية اضغط «Change adapter settings» [[Network]].",
      },
    },
    ...CLASSIC_DNS_STEPS,
  ],
  troubleshooting: [CLASSIC_ADAPTER_TROUBLESHOOTING],
};

// Windows 7 — Control Panel from the Start menu, then the classic flow.
const WINDOWS_7_GUIDE: RawDeviceGuide = {
  device: "windows",
  icon: "Monitor",
  label: "ويندوز 7",
  minutes: 5,
  intro: "في ويندوز 7 نضبط DNS من خصائص المحول عبر لوحة التحكم لحماية هذا الجهاز.",
  steps: [
    {
      title: "افتح مركز الشبكة والمشاركة",
      detail: {
        ar: "افتح «ابدأ» ← «لوحة التحكم» ← «الشبكة والإنترنت» ← «مركز الشبكة والمشاركة» [[Network]].",
        en: "افتح «Start» → «Control Panel» → «Network and Internet» → «Network and Sharing Center» [[Network]].",
      },
    },
    {
      title: "افتح إعدادات المحول",
      detail: {
        ar: "من القائمة الجانبية اضغط «تغيير إعدادات المحول» [[Network]].",
        en: "من القائمة الجانبية اضغط «Change adapter settings» [[Network]].",
      },
    },
    ...CLASSIC_DNS_STEPS,
  ],
  troubleshooting: [CLASSIC_ADAPTER_TROUBLESHOOTING],
};

/** Windows guide variants, keyed by the version the user reported. */
const WINDOWS_GUIDES: Record<WindowsVersion, RawDeviceGuide> = {
  win11: WINDOWS_11_GUIDE,
  win10: WINDOWS_10_GUIDE,
  win8: WINDOWS_8_GUIDE,
  win7: WINDOWS_7_GUIDE,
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
          "ادخل إلى قسم الإنترنت أو WAN أو «الإعدادات المتقدمة» [[Settings]]، وابحث عن خانة DNS. قد تكون تحت اسم «خوادم DNS» أو «DNS Servers».",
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
        a: "تختلف القوائم بين الأجهزة. جرّب البحث في «الإعدادات المتقدمة» أو «الشبكة» أو «WAN». إن لم تجدها، اطلب مساعدتنا وسنتولّى الأمر عنك.",
      },
    ],
  },
  windows: WINDOWS_11_GUIDE,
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
          ar: "من قائمة أبل  اختر «إعدادات النظام» [[Settings]]، ثم «الشبكة».",
          en: "من قائمة أبل  اختر «System Settings» [[Settings]]، ثم «Network».",
        },
      },
      {
        title: "افتح تفاصيل الاتصال",
        detail: {
          ar: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط «تفاصيل…».",
          en: "اختر اتصالك [[Wifi]] (Wi‑Fi)، ثم اضغط «Details…».",
        },
      },
      {
        title: "اذهب إلى DNS",
        detail: "من القائمة الجانبية اختر «DNS» [[Globe]].",
      },
      {
        title: "أضف عنواني الحماية",
        detail:
          "اضغط زر + [[Plus]] وأضف الأساسي {{primary}}، ثم + مرة أخرى وأضف الاحتياطي {{secondary}}. احذف أي عناوين قديمة.",
      },
      {
        title: "موافق ثم تطبيق",
        detail: {
          ar: "اضغط «موافق» [[Save]] ثم «تطبيق». الحماية الآن فعّالة.",
          en: "اضغط «OK» [[Save]] ثم «Apply». الحماية الآن فعّالة.",
        },
      },
    ],
    troubleshooting: [
      {
        q: "الأرقام لم تُحفظ؟",
        a: {
          ar: "تأكد من الضغط على «موافق» ثم «تطبيق». إن بقيت المشكلة، أعد تشغيل الـWi‑Fi (أطفئه وشغّله).",
          en: "تأكد من الضغط على «OK» ثم «Apply». إن بقيت المشكلة، أعد تشغيل الـWi‑Fi (أطفئه وشغّله).",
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
      "أسهل طريقة على أندرويد هي «DNS الخاص» التي تحمي الجهاز على أي شبكة — Wi‑Fi أو بيانات.",
    steps: [
      {
        title: "افتح الإعدادات",
        detail: {
          ar: "اذهب إلى «الإعدادات» [[Settings]] → «الشبكة والإنترنت» (أو «الاتصالات»).",
          en: "اذهب إلى «Settings» [[Settings]] → «Network & internet» (أو «Connections»).",
        },
      },
      {
        title: "ابحث عن DNS الخاص",
        detail: {
          ar: "اختر «متقدم» ثم «DNS الخاص» [[Network]] (Private DNS). في بعض الأجهزة ابحث عن «DNS» في شريط البحث بالإعدادات.",
          en: "اختر «Advanced» ثم «Private DNS» [[Network]]. في بعض الأجهزة ابحث عن «DNS» في شريط البحث بالإعدادات.",
        },
      },
      {
        title: "أدخل عنوان المزوّد",
        detail: {
          ar: "اختر «اسم مضيف موفّر DNS الخاص»، ثم ألصق هذا العنوان: {{doh}}.",
          en: "اختر «Private DNS provider hostname»، ثم ألصق هذا العنوان: {{doh}}.",
        },
      },
      {
        title: "احفظ",
        detail: {
          ar: "اضغط «حفظ» [[Save]]. الحماية تعمل الآن على كل الشبكات.",
          en: "اضغط «Save» [[Save]]. الحماية تعمل الآن على كل الشبكات.",
        },
      },
    ],
    troubleshooting: [
      {
        q: "لا يوجد خيار DNS الخاص؟",
        a: {
          ar: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، يمكنك بدلًا من ذلك تغيير «DNS» يدويًا في إعدادات شبكة الـWi‑Fi.",
          en: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، يمكنك بدلًا من ذلك تغيير «DNS» يدويًا في إعدادات شبكة الـWi‑Fi.",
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
          ar: "اذهب إلى «الإعدادات» [[Settings]] → «Wi‑Fi» [[Wifi]].",
          en: "اذهب إلى «Settings» [[Settings]] → «Wi‑Fi» [[Wifi]].",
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
          ar: "انزل واختر «ضبط DNS» [[Globe]]، ثم بدّله إلى «يدوي».",
          en: "انزل واختر «Configure DNS» [[Globe]]، ثم بدّله إلى «Manual».",
        },
      },
      {
        title: "أضف عنواني الحماية",
        detail: {
          ar: "احذف العناوين الموجودة، ثم اضغط «إضافة خادم» [[Plus]] وأضف الأساسي {{primary}}، وكرّر للاحتياطي {{secondary}}.",
          en: "احذف العناوين الموجودة، ثم اضغط «Add Server» [[Plus]] وأضف الأساسي {{primary}}، وكرّر للاحتياطي {{secondary}}.",
        },
      },
      {
        title: "احفظ",
        detail: {
          ar: "اضغط «حفظ» [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
          en: "اضغط «Save» [[Save]] بالأعلى. الحماية الآن فعّالة على هذه الشبكة.",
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
 * at it (the router does not — see orderedGuides). Desktops use the small
 * NextDNS app; Android uses Private DNS (DoT hostname, no app); Apple mobiles
 * use the App Store app. Tokens: {{id}} profile id, {{dot}} DoT hostname,
 * {{appUrl}} download page. NextDNS UI is English, so labels aren't localized. */

function nextDnsAppGuide(
  device: Device,
  icon: string,
  label: string,
): RawDeviceGuide {
  return {
    device,
    icon,
    label,
    minutes: 4,
    intro:
      "هذا الجهاز يستخدم ملف حمايتك المخصّص من NextDNS. سنثبّت تطبيقًا صغيرًا يربطه بملفك ويطبّق ما اخترت حجبه.",
    steps: [
      {
        title: "حمّل تطبيق NextDNS",
        detail: "افتح المتصفح [[Globe]] وحمّل تطبيق NextDNS من: {{appUrl}}",
      },
      {
        title: "ثبّت التطبيق وافتحه",
        detail:
          "بعد التثبيت افتح التطبيق — ستظهر خانة لإدخال «Configuration ID» (معرّف الملف).",
      },
      {
        title: "أدخل معرّف حمايتك",
        detail: "الصق معرّف ملفك {{id}} في الخانة، ثم اضغط «Save» [[Save]].",
      },
      {
        title: "فعّل الحماية",
        detail:
          "اضغط «Enable» [[ShieldCheck]] وفعّل «Start on login» ليعمل تلقائيًا. حمايتك المخصّصة الآن نشطة على هذا الجهاز.",
      },
    ],
    troubleshooting: [
      {
        q: "لا أجد خانة معرّف الملف؟",
        a: "افتح إعدادات التطبيق (Settings) وابحث عن «Configuration ID»، ثم الصق المعرّف هناك.",
      },
    ],
  };
}

const NEXTDNS_ANDROID_GUIDE: RawDeviceGuide = {
  device: "android",
  icon: "Smartphone",
  label: "أندرويد",
  minutes: 3,
  intro:
    "سنربط أندرويد بملف حمايتك المخصّص عبر «DNS الخاص» — يعمل على كل الشبكات دون أي تطبيق.",
  steps: [
    {
      title: "افتح DNS الخاص",
      detail: {
        ar: "اذهب إلى «الإعدادات» [[Settings]] → «الشبكة والإنترنت» → «DNS الخاص» (Private DNS).",
        en: "اذهب إلى «Settings» [[Settings]] → «Network & internet» → «Private DNS».",
      },
    },
    {
      title: "أدخل اسم المضيف",
      detail: {
        ar: "اختر «اسم مضيف موفّر DNS الخاص»، ثم ألصق هذا العنوان: {{dot}}",
        en: "اختر «Private DNS provider hostname»، ثم ألصق هذا العنوان: {{dot}}",
      },
    },
    {
      title: "احفظ",
      detail: {
        ar: "اضغط «حفظ» [[Save]]. حمايتك المخصّصة تعمل الآن على هذا الجهاز.",
        en: "اضغط «Save» [[Save]]. حمايتك المخصّصة تعمل الآن على هذا الجهاز.",
      },
    },
  ],
  troubleshooting: [
    {
      q: "لا يوجد خيار DNS الخاص؟",
      a: "متوفر على أندرويد 9 وأحدث. إن كان جهازك أقدم، ثبّت تطبيق NextDNS من متجر Play وأدخل معرّف ملفك.",
    },
  ],
};

const NEXTDNS_IPHONE_GUIDE: RawDeviceGuide = {
  device: "iphone",
  icon: "TabletSmartphone",
  label: "آيفون / آيباد",
  minutes: 3,
  intro:
    "سنربط جهاز أبل بملف حمايتك المخصّص عبر تطبيق NextDNS من App Store — يعمل على كل الشبكات.",
  steps: [
    {
      title: "ثبّت تطبيق NextDNS",
      detail: "من App Store [[Globe]] ابحث عن «NextDNS» وثبّته، ثم افتحه.",
    },
    {
      title: "أدخل معرّف حمايتك",
      detail: "الصق معرّف ملفك {{id}}، ثم اضغط «Save» [[Save]].",
    },
    {
      title: "فعّل الحماية",
      detail:
        "اضغط «Enable» [[ShieldCheck]] ووافق على إضافة إعداد VPN عند الطلب. حمايتك الآن نشطة على كل الشبكات.",
    },
  ],
  troubleshooting: [
    {
      q: "يطلب إذن VPN؟",
      a: "هذا طبيعي — يستخدم التطبيق إعداد VPN محليًا لتوجيه الطلبات بأمان دون إبطاء الإنترنت.",
    },
  ],
};

const NEXTDNS_GUIDES: Partial<Record<Device, RawDeviceGuide>> = {
  // Windows is handled by nextDnsWindowsGuide() (manual DNS, version-aware) — see
  // orderedGuides. It is intentionally NOT here, so Windows never gets the app flow.
  mac: nextDnsAppGuide("mac", "Laptop", "ماك — تطبيق NextDNS"),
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
  const saveStep = steps.pop() as RawGuideStep; // the version's final "save" step

  const ipv6Step: RawGuideStep =
    version === "win11"
      ? {
          title: "أضف عنواني الحماية (IPv6)",
          detail: {
            ar: "في نفس نافذة تحرير DNS، فعّل مفتاح «IPv6» وبدّله إلى «يدوي»، ثم ضع {{primary6}} في «DNS المفضّل» و{{secondary6}} في «DNS البديل». هذان العنوانان هما ما يربط الجهاز بملف حمايتك المخصّص.",
            en: "في نفس نافذة تحرير DNS، فعّل مفتاح «IPv6» وبدّله إلى «Manual»، ثم ضع {{primary6}} في «Preferred DNS» و{{secondary6}} في «Alternate DNS». هذان العنوانان هما ما يربط الجهاز بملف حمايتك المخصّص.",
          },
        }
      : {
          title: "أضف عنواني الحماية (IPv6)",
          detail: {
            ar: "اضغط «موافق» لإغلاق نافذة IPv4، ثم من نفس القائمة اختر «Internet Protocol Version 6 (TCP/IPv6)» واضغط «خصائص» [[SquarePen]]. اختر «استخدم عناوين خادم DNS التالية» وضع {{primary6}} في «خادم DNS المفضّل» و{{secondary6}} في «خادم DNS البديل». هذان العنوانان هما ما يربط الجهاز بملف حمايتك المخصّص.",
            en: "اضغط «OK» لإغلاق نافذة IPv4، ثم من نفس القائمة اختر «Internet Protocol Version 6 (TCP/IPv6)» واضغط «Properties» [[SquarePen]]. اختر «Use the following DNS server addresses» وضع {{primary6}} في «Preferred DNS server» و{{secondary6}} في «Alternate DNS server». هذان العنوانان هما ما يربط الجهاز بملف حمايتك المخصّص.",
          },
        };

  return {
    ...base,
    label: `${base.label} — حماية مخصّصة`,
    minutes: base.minutes + 1,
    intro:
      "هذا الجهاز على ملف حمايتك المخصّص. سنطبّقه يدويًا من إعدادات DNS — بلا أي تطبيق، تمامًا كبقية الأجهزة. العنوانان بصيغة IPv6 هما اللذان يربطان الجهاز بملفك ويطبّقان ما اخترت حجبه.",
    steps: [...steps, ipv6Step, saveStep],
    troubleshooting: [
      ...base.troubleshooting,
      {
        q: "الحجب المخصّص لا يعمل؟",
        a: "تأكّد من إدخال عنواني IPv6 بالضبط — فهما اللذان يطبّقان ملفك المخصّص. إن كانت شبكتك لا تدعم IPv6، فالأفضل ضبط الحماية من الراوتر ليشمل المنزل كله، أو تواصل معنا وسنساعدك.",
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
      ...(s.screenshot ? { screenshot: localize(s.screenshot, lang) } : {}),
    })),
    troubleshooting: raw.troubleshooting.map((t) => ({
      q: localize(t.q, lang),
      a: localize(t.a, lang),
    })),
    ...(language ? { language } : {}),
  };
}

/**
 * Order devices for display: router first (protects everything), then the rest.
 * Each guide is rendered in the interface language chosen for that device; the
 * router has no language (it's the home Wi‑Fi and we never ask), so it stays Arabic.
 * The Windows guide additionally depends on the reported Windows version.
 */
export function orderedGuides(
  devices: Device[],
  languages?: Partial<Record<Device, DeviceLanguage>>,
  options?: { windowsVersion?: WindowsVersion; nextDnsDevices?: Device[] },
): DeviceGuide[] {
  const order: Device[] = ["router", "windows", "mac", "android", "iphone"];
  const nextDnsSet = new Set(options?.nextDnsDevices ?? []);
  return order
    .filter((d) => devices.includes(d))
    .map((d) => {
      // Individual devices on the personal profile get the NextDNS guide; the
      // router never does (it carries the whole home's traffic — see caller).
      if (d !== "router" && nextDnsSet.has(d)) {
        // Windows uses the manual-DNS flow (no app), version-aware; other
        // devices use their dedicated NextDNS guide.
        const nd =
          d === "windows"
            ? nextDnsWindowsGuide(options?.windowsVersion ?? "win11")
            : NEXTDNS_GUIDES[d];
        if (nd) return { ...resolveGuide(nd, languages?.[d]), nextDns: true };
      }
      const raw =
        d === "windows"
          ? WINDOWS_GUIDES[options?.windowsVersion ?? "win11"]
          : RAW_GUIDES[d];
      return resolveGuide(raw, languages?.[d]);
    });
}
