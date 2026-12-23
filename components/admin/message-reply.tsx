"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { answerMessage } from "@/app/admin/actions";
import { btn, field } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { MAX_MESSAGE } from "@/lib/message-topics";
import { cn } from "@/lib/utils";

export function MessageReply({ id, name, seenLastAtMs, waiting }: { id: string; name: string; seenLastAtMs: number; waiting: boolean }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function send(body: string | null) {
    start(async () => {
      const res = await answerMessage(id, body, seenLastAtMs).catch(() => ({ ok: false, newer: false, error: undefined }));
      if (!res.ok) {
        toast(res.error ?? "تعذّر الإرسال. حاول مرة أخرى.", "error");
      } else {
        if (body !== null) setText("");
        toast(body === null ? "خرجت من قائمة الانتظار" : res.newer ? `وصل ردك، وكتب ${name} رسالة جديدة` : `أُرسل ردك إلى ${name}`);
      }
      router.refresh();
    });
  }

  return (
    <div className="border-t border-border p-4 sm:p-6">
      <label htmlFor="reply" className="block text-sm font-bold text-ink-700">
        ردك على {name}
      </label>
      <textarea
        id="reply"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_MESSAGE}
        rows={3}
        className={cn(field, "mt-1.5 block py-2.5 leading-7")}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={() => send(text)} disabled={pending || !text.trim()} className={btn("primary")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 rtl:-scale-x-100" />}
          أرسل الرد
        </button>
        {waiting && (
          <button type="button" onClick={() => send(null)} disabled={pending} className={btn("outline")}>
            لا تحتاج ردًا
          </button>
        )}
      </div>
    </div>
  );
}
