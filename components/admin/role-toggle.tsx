"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { setUserRole } from "@/app/admin/actions";
import { btn } from "@/components/app-ui/kit";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { toast } from "@/components/ui/toast";

/** Grant or revoke admin rights (never for your own account), after a question. */
export function RoleToggle({ userId, name, role, isSelf }: { userId: string; name: string; role: "user" | "admin"; isSelf: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const isAdmin = role === "admin";

  if (isSelf) {
    return <p className="text-sm leading-6 text-ink-600">هذا حسابك. لا يمكنك إزالة صلاحياتك عن نفسك.</p>;
  }

  function change() {
    setError(null);
    start(async () => {
      const res = await setUserRole(userId, isAdmin ? "user" : "admin").catch(() => ({
        ok: false,
        error: "تعذّر الاتصال. حاول مرة أخرى.",
      }));
      if (!res.ok) return setError(res.error ?? "تعذّر تحديث الصلاحية.");
      toast(isAdmin ? "تمت إزالة صلاحية الإدارة" : "تم منح صلاحية الإدارة");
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
        className={btn("outline", "w-full")}
      >
        {isAdmin ? <ShieldOff className="size-4.5" /> : <ShieldCheck className="size-4.5" />}
        {isAdmin ? "إزالة صلاحية الإدارة" : "اجعله مديرًا"}
      </button>
      <ConfirmDialog
        open={open}
        pending={pending}
        error={error}
        tone={isAdmin ? "danger" : "primary"}
        icon={isAdmin ? ShieldOff : ShieldCheck}
        title={isAdmin ? `إزالة صلاحية الإدارة من ${name}؟` : `منح ${name} صلاحية الإدارة؟`}
        message={
          isAdmin
            ? "لن يفتح لوحة الإدارة بعد الآن. حسابه وحماياته تبقى كما هي."
            : "سيرى كل المستخدمين وأرقامهم، ويردّ على طلباتهم، ويستطيع حذف الحمايات والحسابات. امنحها لمن تثق به فقط."
        }
        confirmLabel={isAdmin ? "أزل الصلاحية" : "امنحه الصلاحية"}
        onConfirm={change}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
