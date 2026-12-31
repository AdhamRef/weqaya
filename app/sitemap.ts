import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/seo";
import { posts } from "@/lib/blog";
import { englishPosts } from "@/lib/english";

/** Both languages of one page, so each is offered to the right reader. */
const pair = (ar: string, en: string) => ({ languages: { ar: absUrl(ar), en: absUrl(en), "x-default": absUrl(en) } });

/** Every page worth finding. A date only where we know it: a made-up one teaches crawlers to ignore them all. */
export default function sitemap(): MetadataRoute.Sitemap {
  const newest = posts.map((p) => p.updatedAt ?? p.publishedAt).sort().at(-1);
  return [
    { url: absUrl("/"), alternates: pair("/", "/en") },
    { url: absUrl("/en"), alternates: pair("/", "/en") },
    { url: absUrl("/blog"), lastModified: newest },
    ...posts.map((p) => ({
      url: absUrl(`/blog/${p.slug}`),
      lastModified: p.updatedAt ?? p.publishedAt,
      ...(p.english ? { alternates: pair(`/blog/${p.slug}`, p.english) } : {}),
    })),
    ...englishPosts.map((p) => ({
      url: absUrl(`/en/${p.slug}`),
      lastModified: p.updatedAt ?? p.publishedAt,
      ...(p.arabic ? { alternates: pair(p.arabic, `/en/${p.slug}`) } : {}),
    })),
    ...["/start", "/ios", "/about", "/help", "/volunteer", "/privacy", "/terms"].map((path) => ({ url: absUrl(path) })),
  ];
}
