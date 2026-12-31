/**
 * Central SEO configuration, page metadata and structured data (JSON-LD).
 *
 * One source of truth for who we are and where we live. Search engines and AI assistants
 * compare these facts across pages, so say them once, here. Pure and dependency-free:
 * safe to import anywhere (server or client).
 */
import type { Metadata } from "next";

/**
 * The address the site really answers on. The bare weekaya.com redirects here (Vercel), and
 * a canonical link that points at a redirect is ignored, so the bare form is corrected even
 * when it comes from the environment.
 */
const url = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.weekaya.com")
  .replace(/\/$/, "")
  .replace(/^https?:\/\/weekaya\.com$/, "https://www.weekaya.com");

export const SITE = {
  name: "وقاية",
  /** The one Latin spelling, as in the domain and the app. */
  latinName: "Weekaya",
  /** Other ways people write it. */
  altNames: ["Weekaya", "Weqaya", "تطبيق وقاية"],
  url,
  title: "وقاية: تطبيق مجاني لحجب المواقع الإباحية وحماية أولادك",
  description:
    "وقاية (Weekaya) تطبيق عربي مجاني يحجب المواقع الإباحية والمحتوى الضار على موبايلك وأجهزة أولادك. لمن يريد ترك الإباحية ولمن يحمي بيته، بلا إعلانات ولا اشتراك.",
  /**
   * Where the "download the app" CTAs point: the signed Android APK served from
   * public/. Rebuild it with `./gradlew :app:assembleRelease` in vpn-app/ and copy
   * app/build/outputs/apk/release/app-release.apk over public/weekaya.apk.
   */
  appDownloadUrl: "/weekaya.apk",
  /** Filename the browser saves the APK as. */
  appFileName: "Weekaya.apk",
  /** The picture shown when a page is shared: the approved Google Play cover, 1200×630. */
  shareImage: "/share.jpg",
  locale: "ar_AR",
  lang: "ar",
  /**
   * Our official accounts, full addresses ("https://www.instagram.com/…"). Listing one here
   * tells Google and AI assistants it is really us (sameAs) and puts it in llms.txt.
   * Only accounts we own.
   */
  social: [] as string[],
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

/* ── Page metadata ── */

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  lang?: "ar" | "en";
  /** The same page in the other language, when there is one. */
  twin?: string;
  keywords?: string[];
  /** Set for articles. */
  article?: { publishedAt: string; updatedAt?: string; tags?: string[] };
  /** The share picture, when it isn't the site's own (scripts/share-cards.mjs draws the articles'). */
  image?: string;
}

/**
 * What a public page says about itself. Next replaces the parent's `openGraph` whole, so a
 * page that sets only some of it loses the picture or keeps the home page's address: always
 * build it here.
 */
export function pageMeta({ path, title, description, lang = "ar", twin, keywords, article, image }: PageMeta): Metadata {
  const ar = lang === "ar" ? path : twin;
  const en = lang === "en" ? path : twin;
  const picture = image ?? SITE.shareImage;
  return {
    title: lang === "en" || path === "/" ? { absolute: title } : title,
    description,
    keywords,
    alternates: {
      canonical: path,
      ...(ar && en ? { languages: { ar, en, "x-default": en } } : {}),
    },
    openGraph: {
      siteName: lang === "en" ? SITE.latinName : SITE.name,
      locale: lang === "en" ? "en_US" : SITE.locale,
      url: absUrl(path),
      title,
      description,
      images: [{ url: picture, width: 1200, height: 630, alt: title }],
      ...(article
        ? {
            type: "article" as const,
            publishedTime: article.publishedAt,
            modifiedTime: article.updatedAt || article.publishedAt,
            authors: [absUrl("/about")],
            tags: article.tags,
          }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title, description, images: [picture] },
  };
}

/* ── schema.org builders ──────────────────────────────────────────────
   Each returns a plain JSON-LD node. Nodes are linked by @id so search
   engines understand they describe the same entities (the organization,
   the site, the app) across every page. Only facts shown on the site. */

const ORG_ID = `${SITE.url}/#organization`;
const SITE_ID = `${SITE.url}/#website`;
const APP_ID = `${SITE.url}/#app`;

export function organizationSchema() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE.name,
    alternateName: SITE.altNames,
    url: SITE.url,
    logo: {
      "@type": "ImageObject",
      url: absUrl("/icon.png"),
    },
    image: absUrl(SITE.shareImage),
    description: SITE.description,
    knowsLanguage: ["ar", "en"],
    knowsAbout: ["حجب المواقع الإباحية", "ترك الإباحية", "حماية الأطفال على الإنترنت", "Porn blocking", "Quitting pornography", "Online child safety"],
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: absUrl("/help"), availableLanguage: ["ar"] },
    ...(SITE.social.length ? { sameAs: SITE.social } : {}),
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE.url,
    name: SITE.name,
    alternateName: SITE.altNames,
    description: SITE.description,
    inLanguage: ["ar", "en"],
    publisher: { "@id": ORG_ID },
  };
}

/** The app itself. No rating here until there are real public reviews to point to. */
export function appSchema() {
  const play = playStoreUrl();
  return {
    "@type": "MobileApplication",
    "@id": APP_ID,
    name: SITE.name,
    alternateName: SITE.altNames,
    url: SITE.url,
    description: SITE.description,
    applicationCategory: "SecurityApplication",
    applicationSubCategory: "Porn blocker",
    operatingSystem: "Android",
    downloadUrl: play ?? absUrl(SITE.appDownloadUrl),
    ...(play ? { installUrl: play } : {}),
    screenshot: ["/app/home-wink.webp", "/app/block.webp", "/app/lock.webp", "/app/devices.webp"].map(absUrl),
    featureList: [
      "حجب المواقع الإباحية دائمًا، على كل التطبيقات والمتصفحات",
      "حجب القمار والمواعدة والعنف وتطبيقات ومواقع تختارها",
      "انتظار ٣ أيام قبل إيقاف أي حجب",
      "قفل نهائي لما لا تريد الرجوع إليه",
      "لا يعرض أسماء المواقع لأحد، حتى لولي الأمر",
      "خطوات مصوّرة للآيفون والكمبيوتر والراوتر",
    ],
    inLanguage: SITE.lang,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    audience: { "@type": "Audience", audienceType: "Arabic speakers, Muslims who want to quit pornography, and parents" },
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
  path: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  keywords?: string[];
  section?: string;
  lang?: "ar" | "en";
  image: string;
  /** Addresses of the studies and official pages it leans on. */
  sources?: { title: string; url: string }[];
}

export function blogPostingSchema(a: ArticleSchemaInput) {
  const url = absUrl(a.path);
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: a.title,
    description: a.description,
    image: absUrl(a.image),
    inLanguage: a.lang ?? SITE.lang,
    datePublished: a.publishedAt,
    dateModified: a.updatedAt || a.publishedAt,
    keywords: a.keywords?.join("، "),
    articleSection: a.section,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
    isAccessibleForFree: true,
    ...(a.sources?.length ? { citation: a.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.url })) } : {}),
  };
}

/** Wrap one or more nodes into a single @graph document (what pages embed). */
export function graph(...nodes: object[]) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes,
  };
}
