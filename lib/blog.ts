/**
 * The blog — a file-based content system.
 *
 * Each article lives as a typed module in `content/blog/*.tsx` and registers
 * itself here. Pages read only through this module, so the storage could later
 * move to a database without touching the public blog. Everything is static and
 * pre-rendered → the fastest possible pages, which is the strongest SEO base.
 *
 * Pure data + helpers (no server-only imports) so it's safe anywhere.
 */
import type { ReactNode } from "react";

import { post as blockPornSites } from "@/content/blog/how-to-block-porn-sites";
import { post as protectChildren } from "@/content/blog/protect-children-from-pornography";
import { post as harmsOfPorn } from "@/content/blog/harms-of-pornography";
import { post as signsOfAddiction } from "@/content/blog/signs-of-porn-addiction";
import { post as quitPorn } from "@/content/blog/how-to-quit-porn";
import { post as bestApps } from "@/content/blog/best-porn-blocking-apps";
import { post as android } from "@/content/blog/block-porn-on-android";
import { post as iphone } from "@/content/blog/block-porn-on-iphone";
import { post as router } from "@/content/blog/block-porn-on-router";
import { post as childSaw } from "@/content/blog/my-child-saw-porn";

export type Accent = "brand" | "teal" | "mint" | "amber";

export interface BlogPost {
  /** URL slug — also the content file name. */
  slug: string;
  /** Page title + article headline. Front-loads the target search phrase. */
  title: string;
  /** Meta description (~150–160 chars, compelling + keyword-bearing). */
  description: string;
  /** Short summary shown on listing cards. */
  excerpt: string;
  keywords: string[];
  /** Human category label (e.g. "دليل عملي"). */
  category: string;
  tags: string[];
  /** ISO date (YYYY-MM-DD). */
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  accent: Accent;
  /** Optional Q&A → rendered on the page and emitted as FAQPage schema. */
  faq?: { q: string; a: string }[];
  /** Studies and official pages the article leans on, shown at its end. */
  sources?: { title: string; url: string }[];
  /** The English version's address, when there is one. */
  english?: string;
  /** Rich article body (wrapped in <Prose/> by the page). */
  body: ReactNode;
}

/** All posts, newest first; the same day keeps this order. Add new imports above and include them here. */
export const posts: BlogPost[] = [
  quitPorn,
  bestApps,
  android,
  iphone,
  childSaw,
  router,
  blockPornSites,
  protectChildren,
  harmsOfPorn,
  signsOfAddiction,
].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export function getPost(slug: string): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}

export function getAllSlugs(): string[] {
  return posts.map((p) => p.slug);
}

/** Other posts, prioritising ones that share a tag, to keep readers on-site. */
export function getRelated(slug: string, limit = 3): BlogPost[] {
  const current = getPost(slug);
  if (!current) return posts.slice(0, limit);
  const scored = posts
    .filter((p) => p.slug !== slug)
    .map((p) => ({
      p,
      score: p.tags.filter((t) => current.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score || (a.p.publishedAt < b.p.publishedAt ? 1 : -1));
  return scored.slice(0, limit).map((s) => s.p);
}

/** Arabic long-date, e.g. "١٠ يناير ٢٠٢٦". Deterministic (ISO in → string out). */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(iso));
}

export const ACCENT_STYLES: Record<
  Accent,
  { chip: string; iconBg: string; gradient: string }
> = {
  brand: {
    chip: "bg-brand-50 text-brand-700",
    iconBg: "from-brand-500 to-teal-400",
    gradient: "from-brand-500 to-teal-500",
  },
  teal: {
    chip: "bg-teal-50 text-teal-700",
    iconBg: "from-teal-500 to-mint-400",
    gradient: "from-teal-500 to-mint-500",
  },
  mint: {
    chip: "bg-mint-100 text-mint-700",
    iconBg: "from-mint-500 to-teal-500",
    gradient: "from-mint-500 to-teal-500",
  },
  amber: {
    chip: "bg-amber-100 text-amber-700",
    iconBg: "from-amber-400 to-amber-500",
    gradient: "from-amber-400 to-amber-500",
  },
};
