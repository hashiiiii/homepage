import { basename } from "node:path";
import matter from "gray-matter";
import Parser from "rss-parser";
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

const ZENN_USERNAME = "hashiiiii";
const ARTICLES_DIR = `${process.cwd()}/articles`;

async function readArticle(path: string, id: string, lang: Article["lang"]): Promise<Article | undefined> {
  const { content, data } = matter(await Bun.file(path).text());
  if (data.published === false) return;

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

export function validatePost(post: Article): string[] {
  const errors: string[] = [];

  if (!post.title) errors.push(`[${post.id}] title is required`);
  if (!post.date) errors.push(`[${post.id}] date is required`);

  if (post.date) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(post.date)) {
      errors.push(`[${post.id}] date must be in YYYY-MM-DD format`);
    }
  }

  if (!post.content.trim()) errors.push(`[${post.id}] content is required`);

  return errors;
}

async function renderPost(post: Article, hasTranslation: boolean, originalUrl?: string): Promise<LocalPost> {
  const errors = validatePost(post);
  if (errors.length) throw new Error(`${post.lang}: ${errors.join(", ")}`);

  const { content, ...metadata } = post;
  let html = await markdownToHtml(content, { embedOrigin: "https://embed.zenn.studio" });
  if (post.lang === "en") {
    // Zenn inserts a Japanese heading even when the Markdown is in English.
    html = html.replace('<span class="footnotes-title">脚注</span>', '<span class="footnotes-title">Footnotes</span>');
  }
  return { ...metadata, html, hasTranslation, originalUrl };
}

/** Only generate a local translation when the Japanese original is published. */
export async function loadLocalPosts(directory = ARTICLES_DIR): Promise<LocalPost[]> {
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

    posts.push(await renderPost(post, true, `https://zenn.dev/${ZENN_USERNAME}/articles/${slug}`));
  }
  return posts;
}

export function zennItemsToPosts(items: Parser.Item[]) {
  return items.flatMap((item) => {
    const url = URL.parse(item.link || "");
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return [];

    return {
      lang: "ja" as const,
      title: item.title || "Untitled",
      date: new Date(item.pubDate || Date.now()).toISOString().split("T")[0],
      externalUrl: url.href,
    };
  });
}

export async function fetchZennPosts() {
  try {
    const parser = new Parser();
    const feed = await parser.parseURL(`https://zenn.dev/${ZENN_USERNAME}/feed`);

    return zennItemsToPosts(feed.items);
  } catch (error) {
    console.error("Failed to fetch Zenn posts:", error);
    return [];
  }
}
