"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { btn, field, Panel } from "@/components/app-ui/kit";
import { toast } from "@/components/ui/toast";
import { createLink } from "@/lib/admin-actions";
import { KINDS, toCode } from "@/lib/marketing";

const label = "mb-1.5 block text-sm font-bold text-ink-700";

export function NewLink() {
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (data: FormData) => {
    setError(null);
    start(async () => {
      const res = await createLink(data);
      if (!res.ok) return setError(res.error ?? "تعذّر إنشاء الرابط. حاول مرة أخرى.");
      form.current?.reset();
      toast("الرابط جاهز. انسخه من القائمة وأرسله لصاحبه.");
    });
  };

  return (
    <Panel title="رابط جديد" desc="اجعل لكل مؤثر رابطًا، ولكل منصة ينشر عليها رابطًا آخر، لتعرف أيها أفضل.">
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
        className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto]"
      >
        <div>
          <label htmlFor="link-name" className={label}>
            الاسم
          </label>
          <input id="link-name" name="name" required maxLength={60} placeholder="أحمد علي، إنستجرام" className={field} />
        </div>
        <div>
          <label htmlFor="link-kind" className={label}>
            النوع
          </label>
          <select id="link-kind" name="kind" className={field}>
            {Object.entries(KINDS).map(([id, text]) => (
              <option key={id} value={id}>
                {text}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="link-code" className={label}>
            نهاية الرابط، بالإنجليزية
          </label>
          <input
            id="link-code"
            name="code"
            dir="ltr"
            required
            maxLength={40}
            placeholder="ahmed-ig"
            autoCapitalize="none"
            onBlur={(e) => (e.target.value = toCode(e.target.value))}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="link-cost" className={label}>
            التكلفة بالجنيه
          </label>
          <input id="link-cost" name="cost" type="number" inputMode="numeric" min={0} step={1} dir="ltr" placeholder="0" className={field} />
        </div>
        <button type="submit" disabled={pending} className={btn("primary", "sm:col-span-2 lg:col-span-1 lg:mt-6.5")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          أنشئ الرابط
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm font-bold leading-6 text-red-700">
          {error}
        </p>
      )}
    </Panel>
  );
}
