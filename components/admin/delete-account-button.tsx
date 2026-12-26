"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/admin/actions";
import { btn } from "@/components/app-ui/kit";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { toast } from "@/components/ui/toast";

/** Delete someone's account and everything in it, after a question that says who else loses protection. */
export function DeleteAccountButton({ userId, name, protections }: { userId: string; name: string; protections: string[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function remove() {
    setError(null);
    start(async () => {
      const res = await deleteAccount(userId).catch(() => ({ ok: false, error: "تعذّر الاتصال. حاول مرة أخرى." }));
      if (!res.ok) return setError(res.error ?? "لم يكتمل الحذف. حاول مرة أخرى.");
      toast("تم حذف الحساب");
      router.replace("/admin/users");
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
        className={btn("dangerSoft", "w-full")}
      >
        <Trash2 className="size-4.5" />
        احذف الحساب
      </button>
      <ConfirmDialog
        open={open}
        pending={pending}
        error={error}
        icon={Trash2}
        title={`حذف حساب ${name} نهائيًا؟`}
        message={
          <>
            <p>
              يُحذف الحساب وحماياته وأجهزته ورقمه، ولا يمكن التراجع. تتوقف الحماية على موبايلاته ويصبح حذف التطبيق ممكنًا. لو أردت
              مراسلته، فافعل ذلك قبل الحذف.
            </p>
            {protections.length > 0 && <p className="mt-2 font-bold text-red-700">ستتوقف حماية: {protections.join("، ")}.</p>}
          </>
        }
        confirmLabel={pending ? "جارٍ الحذف…" : "احذف نهائيًا"}
        onConfirm={remove}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
