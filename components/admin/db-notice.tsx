import { Database } from "lucide-react";
import { Notice } from "@/components/app-ui/kit";

/** Shown across admin pages when DATABASE_URL isn't configured. */
export function DbNotice() {
  return (
    <Notice tone="wait" icon={Database} title="قاعدة البيانات غير متصلة">
      لن يظهر هنا شيء قبل ضبط{" "}
      <code dir="ltr" className="font-latin">
        DATABASE_URL
      </code>{" "}
      في إعدادات الموقع. هذا لا يعني أنه لا يوجد من ينتظرك.
    </Notice>
  );
}
