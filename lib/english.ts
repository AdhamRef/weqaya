/**
 * The English pages: for Muslims who search, or ask an AI assistant, in English. Same shape
 * as the Arabic blog (lib/blog.ts). The app itself is in Arabic, and every page here says so.
 */
import type { BlogPost } from "@/lib/blog";
import { post as quit } from "@/content/en/how-to-quit-porn-muslim";
import { post as blockers } from "@/content/en/best-porn-blockers-for-muslims";

export interface EnglishPost extends Omit<BlogPost, "english" | "accent"> {
  /** The Arabic version's address, when there is one. */
  arabic?: string;
}

export const englishPosts: EnglishPost[] = [quit, blockers];

export const getEnglishPost = (slug: string) => englishPosts.find((p) => p.slug === slug);
