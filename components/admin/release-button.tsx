"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Clock, LockOpen } from "lucide-react";
import { releaseDevice } from "@/app/admin/actions";
import { btn } from "@/components/app-ui/kit";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import type { ReleaseState } from "@/components/admin/release-state";
import { toast } from "@/components/ui/toast";

/** Let one phone go: protection and reminders stop, and the app can be removed. */
export function ReleaseButton({ id, phone, state }: { id: string; phone: string; state: ReleaseState }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  if (state === "waiting") {
    return (
      <p className="mt-2 flex items-start gap-1.5 text-sm font-bold leading-6 text-amber-800">
        <Clock className="mt-1 size-4 shrink-0" />
        سمحت بالإيقاف وحذف التطبيق. ينفَّذ عندما يتصل الموبايل بالإنترنت، أو عندما يفتح التطبيق.
      </p>
    );
  }
  if (state === "released") {
    return (
      <p className="mt-2 flex items-start gap-1.5 text-sm font-bold leading-6 text-mint-700">
        <CheckCheck className="mt-1 size-4 shrink-0" />
        فُتح القفل، ويمكنه حذف التطبيق.
      </p>
    );
  }

  function release() {
    setError(null);
    start(async () => {
      const res = await releaseDevice(id).catch(() => ({ ok: false, error: "تعذّر الاتصال. حاول مرة أخرى." }));
      if (!res.ok) return setError(res.error ?? "تعذّر إيقاف الحماية. حاول مرة أخرى.");
      toast("تم، وسيصل إشعار إلى الموبايل");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={btn("outline", "mt-3 w-full whitespace-normal")}
      >
        <LockOpen className="size-4.5 shrink-0" />
        أوقف الحماية واسمح بحذف التطبيق
      </button>
      <ConfirmDialog
        open={open}
        pending={pending}
        error={error}
        tone="primary"
        icon={LockOpen}
        title="إيقاف الحماية على هذا الموبايل؟"
        message={
          <>
            <p>
              على <bdi className="font-bold">{phone}</bdi> تتوقف الحماية والتنبيهات، ويُفتح القفل، ويصبح حذف التطبيق ممكنًا.
            </p>
            <p className="mt-2">يبقى حسابه وحماية أجهزته الأخرى كما هي. يصل القرار خلال دقائق لو كان الموبايل متصلًا بالإنترنت.</p>
          </>
        }
        confirmLabel="أوقف الحماية"
        onConfirm={release}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
