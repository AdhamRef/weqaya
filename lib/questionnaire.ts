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
    id: "devices",
    eyebrow: "أجهزتك",
    title: "ما الأجهزة التي تريد حمايتها؟",
    subtitle: "اختر كل ما لديك حتى نغطّيها جميعًا.",
    type: "multi",
    min: 1,
    options: [
      // { value: "router", label: "الراوتر", description: "يحمي كل أجهزة المنزل دفعة واحدة", icon: "Router" },
      { value: "android", label: "أندرويد", description: "هاتف أو جهاز لوحي أندرويد", icon: "Smartphone" },
      { value: "iphone", label: "آيفون / آيباد", description: "أجهزة أبل المحمولة", icon: "TabletSmartphone" },
      { value: "windows", label: "ويندوز", description: "حاسوب يعمل بويندوز", icon: "Monitor" },
      { value: "mac", label: "ماك", description: "حاسوب أبل", icon: "Laptop" },
    ],
  },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
