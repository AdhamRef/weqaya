"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Undo2 } from "lucide-react";
import { btn } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { markContacted } from "@/lib/admin-actions";

/** Off the waiting list once someone wrote to them, and back with one tap if it was a slip. */
export function ContactedButton({ id, name, contacted }: { id: string; name: string; contacted: boolean }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useOptimistic(contacted);
  const router = useRouter();
  const Icon = done ? Undo2 : Check;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setDone(!done);
          const res = await markContacted(id, !done).catch(() => ({ ok: false }));
          if (res.ok) toast(done ? `عاد ${name} إلى المنتظرين` : `تم التواصل مع ${name}`);
          else toast("لم يُحفظ التغيير. حاول مرة أخرى.", "error");
          router.refresh();
        })
      }
      className={btn(done ? "outline" : "soft", "col-span-2")}
    >
      <Icon className="size-4.5" />
      {done ? "أعده إلى المنتظرين" : "تم التواصل"}
    </button>
  );
}
