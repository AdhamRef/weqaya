"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** The header's surface: part of the night sky at the top of the page, night-blue glass once it scrolls. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [top, setTop] = useState(true);
  useEffect(() => {
    const read = () => setTop(scrollY < 24);
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, []);
  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b text-white transition-colors duration-300",
        top ? "border-transparent bg-transparent" : "border-white/10 bg-brand-950/90 backdrop-blur-md",
      )}
    >
      {children}
    </header>
  );
}
