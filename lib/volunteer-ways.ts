/** How someone can help. The app sends the keys (ui/volunteer). */
export const WAYS = [
  { value: "spread", label: "أعرّف الناس بوقاية", hint: "في عائلتك، أو مسجدك، أو مدرستك" },
  { value: "setup", label: "أساعد في التركيب", hint: "تشرح لمن يصعب عليه الأمر" },
  { value: "guidance", label: "أنصح وأدعم", hint: "داعية، أو معالج، أو مربٍّ" },
  { value: "content", label: "أكتب أو أصمّم", hint: "منشورات، وفيديو، وصور" },
  { value: "tech", label: "أبرمج", hint: "التطبيق، أو الموقع، أو تجربتهما" },
  { value: "other", label: "بطريقة أخرى", hint: "عندك فكرة؟ نسمعها منك" },
] as const;

export const MAX_NOTE = 1000;

/* What the app asks about a volunteer, so we know where each of them fits. Every id
   is also in the app's ui/volunteer/VolunteerQuestions.kt (scripts/volunteers.test.mjs
   compares them). */

/** A range, never a birthday. */
export const AGES = [
  { value: "under18", label: "أقل من ١٨" },
  { value: "18-24", label: "١٨ إلى ٢٤" },
  { value: "25-34", label: "٢٥ إلى ٣٤" },
  { value: "35-44", label: "٣٥ إلى ٤٤" },
  { value: "45plus", label: "٤٥ أو أكثر" },
] as const;

export const OCCUPATIONS = [
  { value: "student", label: "طالب" },
  { value: "employee", label: "موظف" },
  { value: "freelance", label: "عمل حر" },
  { value: "home", label: "ربة منزل" },
  { value: "other", label: "غير ذلك" },
] as const;

export const GENDERS = [
  { value: "man", label: "رجل" },
  { value: "woman", label: "امرأة" },
] as const;

export const HOURS = [
  { value: "lt1", label: "أقل من ساعة" },
  { value: "1-3", label: "١ إلى ٣ ساعات" },
  { value: "4-7", label: "٤ إلى ٧ ساعات" },
  { value: "8plus", label: "٨ ساعات أو أكثر" },
] as const;

export const SKILLS = [
  { value: "design", label: "تصميم" },
  { value: "video", label: "مونتاج فيديو" },
  { value: "photo", label: "تصوير" },
  { value: "voice", label: "تعليق صوتي" },
  { value: "writing", label: "كتابة" },
  { value: "social", label: "إدارة صفحات" },
  { value: "audience", label: "عندي متابعون" },
  { value: "marketing", label: "تسويق وإعلانات" },
  { value: "speaking", label: "إلقاء وتقديم" },
  { value: "dawah", label: "دعوة وعلوم شرعية" },
  { value: "counseling", label: "إرشاد نفسي أو أسري" },
  { value: "teaching", label: "تدريس" },
  { value: "coding", label: "برمجة" },
  { value: "testing", label: "تجربة التطبيقات" },
  { value: "languages", label: "ترجمة ولغات" },
  { value: "organizing", label: "تنظيم وإدارة" },
] as const;

type Option = { value: string; label: string };
export const optionLabel = (options: readonly Option[], value: string | null | undefined): string | undefined =>
  options.find((o) => o.value === value)?.label;

export const VOLUNTEER_STATUS = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "active", label: "معنا الآن" },
  { value: "closed", label: "غير متاح" },
] as const;

export const wayLabel = (value: string): string | undefined => WAYS.find((w) => w.value === value)?.label;

export const waysLabel = (ways: string[]): string => ways.map(wayLabel).filter(Boolean).join("، ");
