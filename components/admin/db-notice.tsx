import { Database } from "lucide-react";

/** Shown across admin pages when DATABASE_URL isn't configured. */
export function DbNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500 text-white">
        <Database className="size-7" />
      </div>
      <h1 className="mt-5 text-xl font-extrabold text-brand-800">
        قاعدة البيانات غير مهيّأة
      </h1>
      <p className="mt-2 text-sm leading-6 text-ink-600">
        لعرض بيانات الإدارة، اضبط متغيّر{" "}
        <code className="font-latin">DATABASE_URL</code> على عنوان MongoDB.
      </p>
    </div>
  );
}
