"use client";

import { useEffect } from "react";
import Clarity from "@microsoft/clarity";

/**
 * Boots Microsoft Clarity on the client once the app mounts.
 * The project id comes from NEXT_PUBLIC_CLARITY_PROJECT_ID; without it,
 * Clarity stays disabled (e.g. local dev) so we don't pollute analytics.
 */
export function ClarityAnalytics() {
  useEffect(() => {
    const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
    if (!projectId) return;

    Clarity.init(projectId);
  }, []);

  return null;
}
