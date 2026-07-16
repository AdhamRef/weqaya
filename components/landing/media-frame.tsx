"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Renders a landing image, falling back to an on-brand placeholder that names
 * the file to drop in. Lets the layout ship complete before the art arrives.
 */
export function MediaFrame({
  src,
  alt,
  hint,
  ratio = "aspect-4/3",
  className,
  imgClassName,
}: {
  src: string;
  alt: string;
  /** Arabic art-direction note shown on the placeholder. */
  hint: string;
  ratio?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // The image often fails before hydration, so onError alone never fires.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setMissing(true);
  }, []);

  return (
    <div className={cn("relative overflow-hidden", ratio, className)}>
      {missing ? (
        <div className="flex size-full flex-col items-center justify-center gap-3 border-2 border-dashed border-brand-200 bg-linear-to-br from-brand-50 via-white to-mint-50 p-5 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-teal-500 shadow-soft">
            <ImagePlus className="size-5" />
          </span>
          <p className="max-w-xs text-xs font-bold leading-6 text-brand-700 sm:text-sm">
            {hint}
          </p>
          <code
            dir="ltr"
            className="rounded-full bg-brand-800/90 px-2.5 py-1 font-latin text-[10px] font-bold text-mint-200"
          >
            {src}
          </code>
        </div>
      ) : (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setMissing(true)}
          className={cn("size-full object-cover", imgClassName)}
        />
      )}
    </div>
  );
}
