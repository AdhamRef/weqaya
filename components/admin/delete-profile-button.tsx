"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteProfile } from "@/app/admin/actions";
import { btn, iconBtn } from "@/components/app-ui/kit";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** Delete one protection (from NextDNS and our records), after a question. */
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
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function confirm() {
    setError(null);
    start(async () => {
      const res = await deleteProfile(nextDnsId).catch(() => ({ ok: false, error: "تعذّر الاتصال. حاول مرة أخرى." }));
      if (!res.ok) return setError(res.error ?? "تعذّر حذف الحماية. حاول مرة أخرى.");
      toast("تم حذف الحماية");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });
  }

  const ask = () => {
    setError(null);
    setOpen(true);
  };

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={ask}
          aria-label={`حذف ${name}`}
          title="حذف"
          className={cn(iconBtn, "text-red-600 hover:border-red-200 hover:bg-red-50")}
        >
          <Trash2 className="size-4.5" />
        </button>
      ) : (
        <button type="button" onClick={ask} className={btn("dangerSoft")}>
          <Trash2 className="size-4.5" />
          حذف الحماية
        </button>
      )}

      <ConfirmDialog
        open={open}
        pending={pending}
        error={error}
        title={`حذف «${name}»؟`}
        message="تُحذف نهائيًا من NextDNS ومن سجلاتنا، وتتوقف الحماية على الأجهزة المرتبطة بها. لا يمكن التراجع."
        confirmLabel={pending ? "جارٍ الحذف…" : "احذف نهائيًا"}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
