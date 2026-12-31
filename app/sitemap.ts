import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/seo";
import { posts } from "@/lib/blog";
import { englishPosts } from "@/lib/english";

/** Every page worth finding. A date only where we know it: a made-up one teaches crawlers to ignore them all. */
export default function sitemap(): MetadataRoute.Sitemap {
  const newest = posts.map((p) => p.updatedAt ?? p.publishedAt).sort().at(-1);
  return [
    { url: absUrl("/") },
    { url: absUrl("/blog"), lastModified: newest },
    ...posts.map((p) => ({
      url: absUrl(`/blog/${p.slug}`),
      lastModified: p.updatedAt ?? p.publishedAt,
    })),
    ...englishPosts.map((p) => ({
      url: absUrl(`/en/${p.slug}`),
      lastModified: p.updatedAt ?? p.publishedAt,
    })),
    ...["/start", "/ios", "/about", "/help", "/volunteer", "/privacy", "/terms"].map((path) => ({ url: absUrl(path) })),
  ];
}
