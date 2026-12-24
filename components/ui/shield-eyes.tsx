"use client";

import { useEffect } from "react";

/** How far an eye may move, in the drawing's own units: enough to notice, still the logo. */
const REACH = 20;

/** Makes every awake shield on the page look towards the pointer, or the last tap. */
export function ShieldEyes() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const look = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.querySelectorAll<SVGElement>("[data-shield]").forEach((shield) => {
          const box = shield.getBoundingClientRect();
          if (box.bottom < 0 || box.top > innerHeight) return;
          const x = e.clientX - (box.left + box.width / 2);
          const y = e.clientY - (box.top + box.height * 0.4);
          const far = Math.hypot(x, y) || 1;
          const reach = Math.min(far / 6, REACH);
          shield.style.setProperty("--look-x", `${((x / far) * reach).toFixed(1)}px`);
          shield.style.setProperty("--look-y", `${((y / far) * reach).toFixed(1)}px`);
        });
      });
    };
    addEventListener("pointermove", look, { passive: true });
    addEventListener("pointerdown", look, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", look);
      removeEventListener("pointerdown", look);
    };
  }, []);
  return null;
}
