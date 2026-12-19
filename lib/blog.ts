import { basename } from "node:path";
import matter from "@11ty/gray-matter";
import markdownToHtml from "zenn-markdown-html";

interface Article {
  lang: "ja" | "en";
  id: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  content: string;
}

interface LocalPost extends Omit<Article, "content"> {
  html: string;
  hasTranslation: boolean;
  originalUrl?: string;
}

export const ZENN_URL = "https://zenn.dev/hashiiiii";

async function readArticle(path: string, id: string, lang: Article["lang"]): Promise<Article | undefined> {
  const { content, data } = matter(await Bun.file(path).text());
  if (lang === "ja" ? data.published !== true : data.published === false) return;

  return {
    id,
    lang,
    title: String(data.title || ""),
    excerpt: String(data.excerpt || ""),
    content,
    date: String(data.date || new Date().toISOString().split("T")[0]),
    readTime: String(data.readTime || "5 min"),
  };
}

export function renderMarkdown(content: string) {
  return markdownToHtml(content, { embedOrigin: "https://embed.zenn.studio" });
}

async function renderPost(post: Article, hasTranslation: boolean, originalUrl?: string): Promise<LocalPost> {
  const { content, ...metadata } = post;
  const source = `${post.lang}: [${post.id}]`;
  if (!post.title.trim()) throw new Error(`${source} title is required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) throw new Error(`${source} date must be in YYYY-MM-DD format`);
  if (!content.trim()) throw new Error(`${source} content is required`);

  const html = await renderMarkdown(content);
  return { ...metadata, html, hasTranslation, originalUrl };
}

export async function loadLocalPosts(directory = "articles"): Promise<LocalPost[]> {
  const posts: LocalPost[] = [];
  for (const filename of new Bun.Glob("*.md").scanSync(directory)) {
    const id = basename(filename, ".md");
    const original = await readArticle(`${directory}/${filename}`, id, "ja");
    if (!original) continue;

    const path = `${directory}/en/${filename}`;
    const translation = (await Bun.file(path).exists()) ? await readArticle(path, id, "en") : undefined;
    posts.push(await renderPost(original, Boolean(translation)));
    if (translation) {
      const { date, readTime } = original;
      posts.push(await renderPost({ ...translation, date, readTime }, true));
    }
  }

  // Zenn originals live off-site. Keep the English pages independent of the rolling RSS feed.
  for (const filename of new Bun.Glob("en/zenn/*.md").scanSync(directory)) {
    const slug = basename(filename, ".md");
    const post = await readArticle(`${directory}/${filename}`, `zenn-${slug}`, "en");
    if (!post) continue;

    posts.push(await renderPost(post, true, `${ZENN_URL}/articles/${slug}`));
  }
  return posts;
}

export function parseZennFeed(xml: string) {
  const { rss } = Bun.XML.parse(xml);
  if (typeof rss !== "object") return [];
  const { channel } = rss;
  if (typeof channel !== "object" || Array.isArray(channel)) return [];

  // Bun.XML returns a single element rather than an array for a one-item feed.
  const items = channel.item ?? [];
  return (Array.isArray(items) ? items : [items]).flatMap((item) => {
    if (typeof item !== "object" || typeof item.link !== "string") return [];
    const url = URL.parse(item.link);
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return [];

    const date = new Date(typeof item.pubDate === "string" ? item.pubDate : Date.now());
    if (Number.isNaN(date.getTime())) return [];
    return {
      lang: "ja" as const,
      title: typeof item.title === "string" && item.title ? item.title : "Untitled",
      date: date.toISOString().split("T")[0],
      externalUrl: url.href,
    };
  });
}

export async function fetchZennPosts() {
  try {
    const response = await fetch(`${ZENN_URL}/feed`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseZennFeed(await response.text());
  } catch (error) {
    console.warn("Failed to fetch Zenn posts:", error);
    return [];
  }
}
