import { Smartphone } from "lucide-react";
import { Pill } from "@/components/app-ui/kit";
import { deviceName, type Phone } from "@/lib/device-stats";
import { isProtectionLive } from "@/lib/devices";
import { timeSince } from "@/lib/protection-status";

const STOPPED: Record<string, string> = {
  user: "أوقفها من التطبيق",
  revoked: "أوقفها من إعدادات الموبايل",
  killed: "الموبايل أغلق التطبيق",
  error: "توقفت بسبب عطل",
};

/** What helps us help: the exact phone, whether protection runs on it, and why not. */
export function PhoneFacts({ phone, now, label }: { phone: Phone; now: number; label?: string }) {
  const live = isProtectionLive(phone);
  const seen = timeSince(phone.lastSeenAt?.toISOString() ?? null, now);
  const state = live
    ? ({ tone: "good", text: "الحماية تعمل" } as const)
    : phone.vpnRunning
      ? ({ tone: "wait", text: "لا يصلنا خبر منه" } as const)
      : ({ tone: "wait", text: "الحماية متوقفة" } as const);
  const facts = [
    phone.androidVersion && `أندرويد ${phone.androidVersion}`,
    !live && !phone.vpnRunning && STOPPED[phone.stoppedReason ?? ""],
    seen && `آخر ظهور ${seen}`,
  ].filter(Boolean);
  return (
    <div className="flex items-start gap-3">
      <Smartphone className="mt-1 size-5 shrink-0 text-ink-500" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {label && <span className="text-sm text-ink-600">{label}</span>}
          <bdi className="break-words font-bold text-brand-800">{deviceName(phone)}</bdi>
          <Pill tone={state.tone}>{state.text}</Pill>
        </p>
        <p className="mt-0.5 text-sm leading-6 text-ink-600">{facts.join("، ")}</p>
        {phone.batteryOptimizationEnabled && (
          <p className="text-sm font-bold leading-6 text-amber-800">توفير البطارية قد يغلق التطبيق على هذا الموبايل.</p>
        )}
      </div>
    </div>
  );
}
