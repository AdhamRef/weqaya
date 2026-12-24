"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The header's surface. Over a night sky it is clear, and turns white once the page
 * scrolls; what is inside reads `group-data-[night=true]/header` to change colour with it.
 */
export function HeaderShell({ night, children }: { night: boolean; children: React.ReactNode }) {
  const [top, setTop] = useState(true);
  useEffect(() => {
    if (!night) return;
    const read = () => setTop(scrollY < 24);
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [night]);
  const clear = night && top;
  return (
    <header
      data-night={clear}
      className={cn("group/header sticky top-0 z-50 transition-colors duration-300", clear ? "bg-transparent" : "border-b border-border/70 bg-white/92 backdrop-blur-md")}
    >
      {children}
    </header>
  );
}
