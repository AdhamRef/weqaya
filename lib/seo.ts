/**
 * Central SEO configuration and structured-data (JSON-LD) builders.
 *
 * One source of truth for the site's identity, canonical URLs, and the
 * schema.org graph we expose to search engines. Keeping this here (rather than
 * scattered across pages) makes every page consistent and easy to audit — which
 * is exactly what ranking well rewards.
 *
 * Pure and dependency-free: safe to import anywhere (server or client).
 */

export const SITE = {
  name: "وقاية",
  altName: "Weqaya",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://weekaya.com").replace(
    /\/$/,
    "",
  ),
  title: "وقاية - احمِ نفسك وأهلك من الإباحية والمحتوى الضار، مجانًا",
  description:
    "تطبيق مجاني يحجب الإباحية والمحتوى الضار على أجهزتك وأجهزة أولادك. تختار ما يُغلق، ووقاية يحرس الباب ليلًا ونهارًا، بلا إعلانات ولا اشتراك.",
  /**
   * Where the "download the app" CTAs point: the signed Android APK served from
   * public/. Rebuild it with `./gradlew :app:assembleRelease` in vpn-app/ and copy
   * app/build/outputs/apk/release/app-release.apk over public/weekaya.apk.
   */
  appDownloadUrl: "/weekaya.apk",
  /** Filename the browser saves the APK as. */
  appFileName: "Weekaya.apk",
  locale: "ar_AR",
  lang: "ar",
  /** Update to the real handle once the account exists. */
  twitter: "@weqaya",
  keywords: [
    "حجب المواقع الإباحية",
    "حماية الأطفال على الإنترنت",
    "حماية العائلة من الإباحية",
    "الرقابة الأبوية",
    "حجب المحتوى الضار",
    "أمان العائلة الرقمي",
    "منع المواقع الإباحية على الأجهزة",
    "برنامج حجب الإباحية مجاني",
    "فلترة الإنترنت للأطفال",
    "وقاية",
  ],
} as const;

/**
 * Weqaya on Google Play, once it's there: set PLAY_STORE_LIVE=1. Until then our links
 * open the website, never a store page that doesn't exist.
 */
export const playStoreUrl = () =>
  process.env.PLAY_STORE_LIVE === "1" ? "https://play.google.com/store/apps/details?id=com.weqaya.protect" : null;

/** Absolute URL for a site-relative path (used in JSON-LD, which needs full URLs). */
export function absUrl(path = "/"): string {
  if (!path || path === "/") return SITE.url;
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/* ── schema.org builders ──────────────────────────────────────────────
   Each returns a plain JSON-LD node. Nodes are linked by @id so search
   engines understand they describe the same entities (the organization,
   the site) across every page. */

const ORG_ID = `${SITE.url}/#organization`;
const SITE_ID = `${SITE.url}/#website`;

export function organizationSchema() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE.name,
    alternateName: SITE.altName,
    url: SITE.url,
    logo: {
      "@type": "ImageObject",
      url: absUrl("/icon.png"),
    },
    image: absUrl("/opengraph-image"),
    description: SITE.description,
    foundingDate: "2025",
    knowsLanguage: ["ar", "en"],
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE.url,
    name: SITE.name,
    alternateName: SITE.altName,
    description: SITE.description,
    inLanguage: SITE.lang,
    publisher: { "@id": ORG_ID },
  };
}

/** The product itself, as a free security web app — eligible for rich results. */
export function webApplicationSchema() {
  return {
    "@type": "WebApplication",
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Windows, macOS, Android, iOS, Router",
    browserRequirements: "Requires a device that supports DNS configuration",
    inLanguage: SITE.lang,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: { "@id": ORG_ID },
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbSchema(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absUrl(c.path),
    })),
  };
}

export interface QA {
  q: string;
  a: string;
}

export function faqSchema(items: QA[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
}

export interface ArticleSchemaInput {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  keywords?: string[];
  section?: string;
}

export function blogPostingSchema(a: ArticleSchemaInput) {
  const url = absUrl(`/blog/${a.slug}`);
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: a.title,
    description: a.description,
    image: absUrl(`/blog/${a.slug}/opengraph-image`),
    inLanguage: SITE.lang,
    datePublished: a.publishedAt,
    dateModified: a.updatedAt || a.publishedAt,
    keywords: a.keywords?.join("، "),
    articleSection: a.section,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isAccessibleForFree: true,
  };
}

/** Wrap one or more nodes into a single @graph document (what pages embed). */
export function graph(...nodes: object[]) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes,
  };
}
