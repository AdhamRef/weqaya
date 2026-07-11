"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteProfile } from "@/app/admin/actions";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { cn } from "@/lib/utils";

/** Delete a single protection profile (from NextDNS + our records), with a
 *  confirmation step. Use `variant="button"` for a labelled control. */
export function DeleteProfileButton({
  nextDnsId,
  name,
  variant = "icon",
  redirectTo,
}: {
  nextDnsId: string;
  name: string;
  variant?: "icon" | "button";
  redirectTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function confirm() {
    start(async () => {
      const res = await deleteProfile(nextDnsId);
      if (res.ok) {
        toast("تم حذف ملف الحماية");
        setOpen(false);
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      } else {
        toast(res.error ?? "تعذّر حذف الملف");
      }
    });
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`حذف ملف ${name}`}
          className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-ink-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 className="size-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-600 transition-colors hover:bg-red-50",
          )}
        >
          <Trash2 className="size-4" />
          حذف ملف الحماية
        </button>
      )}

      <ConfirmDialog
        open={open}
        pending={pending}
        title="حذف ملف الحماية؟"
        message={
          <>
            سيُحذف ملف <span className="font-bold text-brand-700">{name}</span> نهائيًا
            من NextDNS ومن سجلّاتنا، وستتوقّف الحماية على الأجهزة المرتبطة به. لا
            يمكن التراجع عن هذا الإجراء.
          </>
        }
        confirmLabel="نعم، احذف الملف"
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
