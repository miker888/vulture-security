import fs from "node:fs";
import path from "node:path";

// Blog posts are Markdown files in src/content/posts.
// Add a file, push to main, and the site rebuilds with the new post.
// The file name becomes the URL: fire-watch-calgary.md -> /blog/fire-watch-calgary/
//
// Each file starts with a front matter block:
//
// ---
// title: Post title (also the page title in Google)
// excerpt: One or two sentences, under ~155 characters. Used as the meta description.
// keyword: the main search phrase the post targets (for our tracking, not shown)
// date: 2026-12-03
// updated: 2026-12-10   (optional, when the post is revised)
// author: Vulture Security Services
// draft: false
// ---

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  keyword: string;
  date: string;
  updated: string;
  author: string;
  draft: boolean;
  content: string;
  readingMinutes: number;
};

const POSTS_DIR = path.join(process.cwd(), "src/content/posts");

function parse(file: string): Post {
  const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let content = raw;

  if (match) {
    content = match[2];
    for (const line of match[1].split(/\r?\n/)) {
      if (line.trim().startsWith("#")) continue;
      const i = line.indexOf(":");
      if (i === -1) continue;
      const key = line.slice(0, i).trim();
      const value = line
        .slice(i + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
      meta[key] = value;
    }
  }

  const words = content.split(/\s+/).filter(Boolean).length;

  return {
    slug: file.replace(/\.md$/, ""),
    title: meta.title ?? file,
    excerpt: meta.excerpt ?? "",
    keyword: meta.keyword ?? "",
    date: meta.date ?? "",
    updated: meta.updated ?? "",
    author: meta.author ?? "Vulture Security Services",
    draft: meta.draft === "true",
    content: content.trim(),
    readingMinutes: Math.max(1, Math.round(words / 230)),
  };
}

/** Published posts, newest first. Drafts are left out of the build. */
export function getPublishedPosts(limit?: number): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const posts = fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map(parse)
    .filter((p) => !p.draft)
    .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1));
  return limit ? posts.slice(0, limit) : posts;
}

export function getPostBySlug(slug: string): Post | null {
  return getPublishedPosts().find((p) => p.slug === slug) ?? null;
}

/** Other posts to link from the bottom of a post, newest first. */
export function getRelatedPosts(slug: string, limit = 3): Post[] {
  return getPublishedPosts()
    .filter((p) => p.slug !== slug)
    .slice(0, limit);
}

export function formatPostDate(value: string) {
  if (!value) return "";
  // Dates are plain YYYY-MM-DD; parse at noon so time zones never shift the day.
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
