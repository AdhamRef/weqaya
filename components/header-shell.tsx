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
        "sticky top-0 z-50 text-white transition-[background-color,box-shadow] duration-300",
        // A shadow, not a border: a border makes the header taller than the space the sky slides under.
        top ? "bg-transparent" : "bg-brand-950/90 shadow-[0_1px_0_rgb(255_255_255/0.1)] backdrop-blur-md",
      )}
    >
      {children}
    </header>
  );
}
