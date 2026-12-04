"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { SITE } from "@/lib/seo";

/** iPhone, iPod, or an iPad (which reports itself as a Mac with touch). */
function detectIos(): boolean {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

const subscribe = () => () => {};

/** False on the server and in the first paint; the real answer after hydration. */
export function useIsIos(): boolean {
  return useSyncExternalStore(subscribe, detectIos, () => false);
}

/**
 * "Download the app": the Android APK for everyone, and the iPhone install page
 * for iPhone/iPad visitors, who can't run an APK.
 */
export function AppDownloadLink({
  className,
  children,
  iosChildren,
  onClick,
}: {
  className?: string;
  children: ReactNode;
  /** What to show on an iPhone; defaults to `children`. */
  iosChildren?: ReactNode;
  onClick?: () => void;
}) {
  const ios = useIsIos();
  if (ios) {
    return (
      <Link href="/ios" className={className} onClick={onClick}>
        {iosChildren ?? children}
      </Link>
    );
  }
  return (
    <a href={SITE.appDownloadUrl} download={SITE.appFileName} className={className} onClick={onClick}>
      {children}
    </a>
  );
}

/**
 * The other platform's button, beside the main one: "for iPhone" for everyone
 * else, and "for Android" on an iPhone (where the main button is the iPhone one).
 */
export function OtherPlatformLink({
  className,
  iosLabel,
  androidLabel,
}: {
  className?: string;
  iosLabel: ReactNode;
  androidLabel: ReactNode;
}) {
  const ios = useIsIos();
  if (ios) {
    return (
      <a href={SITE.appDownloadUrl} download={SITE.appFileName} className={className}>
        {androidLabel}
      </a>
    );
  }
  return (
    <Link href="/ios" className={className}>
      {iosLabel}
    </Link>
  );
}
