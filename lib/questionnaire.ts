import type { Answers } from "./types";

/**
 * The conversational assessment.
 *
 * Every question has a purpose in the recommendation. The tone is warm and
 * human — never a government form. Icon names map to lucide-react icons in
 * the client component, keeping this file pure serializable data.
 */

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
  icon: string;
  /** Renders a divider before this option, splitting it into a second group. */
  separated?: boolean;
}

export interface Question {
  /** Maps directly onto a field of `Answers`. */
  id: keyof Answers;
  eyebrow: string;
  title: string;
  subtitle: string;
  type: "single" | "multi";
  options: QuestionOption[];
  /** Minimum selections required for multi-select questions. */
  min?: number;
}

export const QUESTIONS: Question[] = [
  {
    id: "audience",
    eyebrow: "لنتعرف عليك",
    title: "من الذي تريد حمايته؟",
    subtitle: "سنبني توصيتنا حول من يهمك أمره.",
    type: "single",
    options: [
      { value: "self", label: "نفسي", description: "أريد أن أحمي نفسي بصدق", icon: "User" },
      { value: "child", label: "طفل", description: "طفل صغير في المنزل", icon: "Baby" },
      { value: "teen", label: "مراهق", description: "ابن أو ابنة في سن المراهقة", icon: "GraduationCap" },
      { value: "family", label: "عائلتي بالكامل", description: "كل من في المنزل", icon: "Users" },
      // { value: "organization", label: "مؤسسة", description: "مكتب أو مدرسة أو جهة عمل", icon: "Building2" },
      { value: "someone_else", label: "لشخص آخر", description: "أجهّز الحماية لشخص أعرفه", icon: "UserPlus", separated: true },
      { value: "another_family", label: "لعائلة أخرى", description: "أحمي عائلة قريب أو صديق", icon: "HeartHandshake" },
    ],
  },
  {
    id: "block",
    eyebrow: "الحماية",
    title: "ما الذي تريد حجبه؟",
    subtitle: "اختر كل ما ينطبق — يمكنك تحديد أكثر من فئة.",
    type: "multi",
    min: 1,
    options: [
      { value: "pornography", label: "المحتوى الإباحي", description: "المواقع والصور الإباحية", icon: "ShieldOff" },
      { value: "malware", label: "البرمجيات الخبيثة", description: "الفيروسات والتصيّد الاحتيالي", icon: "Bug" },
      { value: "violence", label: "العنف والمحتوى الصادم", description: "مشاهد قاسية أو مؤذية", icon: "Swords" },
      { value: "gambling", label: "المقامرة والرهان", description: "مواقع الميسر والرهانات", icon: "Dice5" },
      { value: "dating", label: "مواقع المواعدة", description: "تطبيقات ومواقع التعارف", icon: "Heart" },
      { value: "social", label: "التواصل الاجتماعي", description: "مثل فيسبوك وإنستغرام", icon: "MessageCircle" },
      { value: "gaming", label: "الألعاب", description: "منصات ومواقع الألعاب", icon: "Gamepad2" },
      { value: "streaming", label: "منصات البث", description: "مثل يوتيوب ونتفليكس", icon: "Clapperboard" },
    ],
  },
  {
    id: "priority",
    eyebrow: "ما يهمك",
    title: "ما الأهم بالنسبة لك؟",
    subtitle: "لا يوجد خيار خاطئ — هذا يساعدنا على الموازنة.",
    type: "single",
    options: [
      { value: "protection", label: "أقصى درجات الحماية", description: "الحجب الأقوى قبل أي شيء", icon: "ShieldCheck" },
      { value: "privacy", label: "الخصوصية", description: "ألّا يُسجَّل نشاطي", icon: "Lock" },
      { value: "speed", label: "سرعة الإنترنت", description: "حماية دون إبطاء", icon: "Zap" },
      { value: "balance", label: "التوازن", description: "قليل من كل شيء", icon: "Scale" },
    ],
  },
  {
    id: "tech",
    eyebrow: "الراحة التقنية",
    title: "ما مدى ارتياحك مع التقنية؟",
    subtitle: "بكل صدق — سنرشدك مهما كان مستواك.",
    type: "single",
    options: [
      { value: "beginner", label: "مبتدئ", description: "أفضّل أبسط طريقة ممكنة", icon: "Sprout" },
      { value: "intermediate", label: "متوسط", description: "أتدبّر أمري مع القليل من الإرشاد", icon: "Wrench" },
      { value: "advanced", label: "متقدم", description: "مرتاح مع الإعدادات المتقدمة", icon: "Terminal" },
    ],
  },
  {
    id: "devices",
    eyebrow: "أجهزتك",
    title: "ما الأجهزة التي تريد حمايتها؟",
    subtitle: "اختر كل ما لديك حتى نغطّيها جميعًا.",
    type: "multi",
    min: 1,
    options: [
      { value: "router", label: "الراوتر", description: "يحمي كل أجهزة المنزل دفعة واحدة", icon: "Router" },
      { value: "windows", label: "ويندوز", description: "حاسوب يعمل بويندوز", icon: "Monitor" },
      { value: "mac", label: "ماك", description: "حاسوب أبل", icon: "Laptop" },
      { value: "android", label: "أندرويد", description: "هاتف أو جهاز لوحي أندرويد", icon: "Smartphone" },
      { value: "iphone", label: "آيفون / آيباد", description: "أجهزة أبل المحمولة", icon: "TabletSmartphone" },
    ],
  },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
