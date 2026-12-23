import { CalendarClock, CheckCircle2, CircleAlert, Clock, PhoneCall, type LucideIcon } from "lucide-react";
import { Notice, type Tone } from "@/components/app-ui/kit";

/** null: they never asked. "failed": we couldn't look. */
export type RequestState = { status: string; date: string } | "failed" | null;

const STATUS: Record<string, { tone: Tone; icon: LucideIcon; title: string; text: string }> = {
  new: { tone: "info", icon: Clock, title: "وصلنا طلبك، ولم نتواصل معك بعد", text: "لا تحتاج أن ترسله مرة أخرى." },
  contacted: { tone: "info", icon: PhoneCall, title: "تواصلنا معك بخصوص طلبك", text: "إن لم يصلك شيء منا، أرسل طلبًا جديدًا." },
  scheduled: { tone: "info", icon: CalendarClock, title: "طلبك له موعد", text: "إن تغيّر وقتك، أرسل طلبًا جديدًا بالوقت المناسب." },
  done: { tone: "good", icon: CheckCircle2, title: "طلبك السابق انتهى", text: "تحتاج مساعدة أخرى؟ أرسل طلبًا جديدًا." },
};

export function LastRequest({ state }: { state: NonNullable<RequestState> }) {
  if (state === "failed") {
    return (
      <Notice tone="quiet" icon={CircleAlert} title="تعذّر معرفة إن كان لك طلب سابق">
        إن كنت أرسلت طلبًا من قبل فهو محفوظ عندنا.
      </Notice>
    );
  }
  const s = STATUS[state.status] ?? STATUS.new;
  return (
    <Notice tone={s.tone} icon={s.icon} title={s.title}>
      أرسلته يوم {state.date}. {s.text}
    </Notice>
  );
}
