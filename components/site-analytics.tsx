"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

/*
  How many visit the public pages, through Umami: no cookies and no recording of what
  people do. Only weekaya.com itself is counted, never a copy or a test.

  Each visit is sent by hand, with the page's address and our own link's tags alone: an
  address can carry someone's answers (?a=…), and account pages are nobody's business.
*/

/** Public: it is in every page Umami counts. */
const ID = "5b215f57-5ca8-42d3-a69f-4dcd549549ce";
const PUBLIC = /^\/($|start$|register$|about$|help$|ios$|volunteer$|blog($|\/)|privacy$|terms$|en($|\/))/;

declare global {
  interface Window {
    umami?: { track: (change: (props: Record<string, unknown>) => Record<string, unknown>) => void };
  }
}

export function SiteAnalytics() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready || !PUBLIC.test(pathname)) return;
    const tags = new URLSearchParams([...new URLSearchParams(window.location.search)].filter(([k]) => k.startsWith("utm_"))).toString();
    const from = document.referrer && new URL(document.referrer).host !== window.location.host ? new URL(document.referrer).origin : "";
    window.umami?.track((props) => ({ ...props, url: pathname + (tags && `?${tags}`), referrer: from }));
  }, [pathname, ready]);

  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id={ID}
      data-domains="www.weekaya.com"
      data-auto-track="false"
      data-do-not-track="true"
      strategy="afterInteractive"
      onReady={() => setReady(true)}
    />
  );
}
