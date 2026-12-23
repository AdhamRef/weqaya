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

export const VOLUNTEER_STATUS = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "active", label: "معنا الآن" },
  { value: "closed", label: "غير متاح" },
] as const;

export const wayLabel = (value: string): string | undefined => WAYS.find((w) => w.value === value)?.label;

export const waysLabel = (ways: string[]): string => ways.map(wayLabel).filter(Boolean).join("، ");
