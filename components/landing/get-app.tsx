import { Apple, Download, Smartphone } from "lucide-react";
import { AppDownloadLink, OtherPlatformLink } from "@/components/app-download-link";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The page's one action, the same wherever it appears. */
export function GetApp({ tone = "light", className }: { tone?: "night" | "light"; className?: string }) {
  const night = tone === "night";
  return (
    <div className={cn("flex flex-col gap-x-6 gap-y-4 sm:flex-row sm:items-center", className)}>
      <AppDownloadLink
        className={buttonClasses({ variant: night ? "mint" : "primary", size: "lg", className: "text-[1.0625rem]" })}
        iosChildren={
          <>
            <Apple className="size-5" />
            ثبّت وقاية على الآيفون
          </>
        }
      >
        <Download className="size-5" />
        حمّل وقاية مجانًا
      </AppDownloadLink>
      <OtherPlatformLink
        className={cn(
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 font-bold underline decoration-1 underline-offset-8 transition-colors",
          night ? "text-white/85 decoration-white/40 hover:text-mint-200" : "text-brand-700 decoration-brand-200 hover:text-teal-600",
        )}
        iosLabel={
          <>
            <Apple className="size-4.5" />
            للآيفون والآيباد
          </>
        }
        androidLabel={
          <>
            <Smartphone className="size-4.5" />
            لأندرويد
          </>
        }
      />
    </div>
  );
}
