import { basename } from "node:path";
import matter from "gray-matter";
import Parser from "rss-parser";
import markdownToHtml from "zenn-markdown-html";

export interface BlogPost {
  lang: "ja" | "en";
  id: string;
  title: string;
  excerpt: string;
  date: string;
  tags: string[];
  readTime: string;
  published?: boolean;
  source?: "local" | "zenn";
  externalUrl?: string;
}

export interface BlogPostWithContent extends BlogPost {
  content: string;
  html: string;
}

export interface LocalPost extends BlogPostWithContent {
  hasTranslation: boolean;
  originalUrl?: string;
}

const ZENN_USERNAME = "hashiiiii";
const ARTICLES_DIR = `${process.cwd()}/articles`;

/**
 * Parse markdown file and extract blog post data
 */
function extractPost(fileContent: string, id: string, lang: BlogPost["lang"]): BlogPostWithContent {
  const { content, data } = matter(fileContent);

  return {
    id,
    lang,
    title: String(data.title || ""),
    excerpt: String(data.excerpt || ""),
    content,
    html: "",
    date: String(data.date || new Date().toISOString().split("T")[0]),
    tags: Array.isArray(data.topics) ? data.topics : [],
    readTime: String(data.readTime || "5 min"),
    published: typeof data.published === "boolean" ? data.published : true,
    source: "local",
  };
}

/**
 * Validate a blog post's required fields
 */
export function validatePost(post: BlogPostWithContent): string[] {
  const errors: string[] = [];

  if (!post.title) errors.push(`[${post.id}] title is required`);
  if (!post.date) errors.push(`[${post.id}] date is required`);

  if (post.date) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(post.date)) {
      errors.push(`[${post.id}] date must be in YYYY-MM-DD format`);
    }
  }

  if (!Array.isArray(post.tags)) {
    errors.push(`[${post.id}] tags must be an array`);
  }

  if (!post.content.trim()) errors.push(`[${post.id}] content is required`);

  return errors;
}

/** Only the Japanese original controls the slug, publication date and metadata. */
async function loadTranslation(directory: string, filename: string, original: BlogPostWithContent) {
  const file = Bun.file(`${directory}/en/${filename}`);
  if (!(await file.exists())) return;

  const { content, data } = matter(await file.text());
  if (data.published === false) return;

  return {
    ...original,
    lang: "en" as const,
    title: String(data.title || ""),
    excerpt: String(data.excerpt || ""),
    content,
  };
}

async function renderPost(post: LocalPost): Promise<LocalPost> {
  const errors = validatePost(post);
  if (errors.length) throw new Error(`${post.lang}: ${errors.join(", ")}`);

  let html = await markdownToHtml(post.content, { embedOrigin: "https://embed.zenn.studio" });
  if (post.lang === "en") {
    // Zenn inserts a Japanese heading even when the Markdown is in English.
    html = html.replace('<span class="footnotes-title">脚注</span>', '<span class="footnotes-title">Footnotes</span>');
  }
  return { ...post, html };
}

/** Only generate a local translation when the Japanese original is published. */
export async function loadLocalPosts(directory = ARTICLES_DIR): Promise<LocalPost[]> {
  const posts: LocalPost[] = [];
  for (const filename of new Bun.Glob("*.md").scanSync(directory)) {
    const original = extractPost(await Bun.file(`${directory}/${filename}`).text(), basename(filename, ".md"), "ja");
    if (!original.published) continue;

    const translation = await loadTranslation(directory, filename, original);
    posts.push(await renderPost({ ...original, hasTranslation: Boolean(translation) }));
    if (translation) posts.push(await renderPost({ ...translation, hasTranslation: true }));
  }

  // Zenn originals live off-site. Keep the English pages independent of the rolling RSS feed.
  for (const filename of new Bun.Glob("en/zenn/*.md").scanSync(directory)) {
    const slug = basename(filename, ".md");
    const post = extractPost(await Bun.file(`${directory}/${filename}`).text(), `zenn-${slug}`, "en");
    if (!post.published) continue;

    posts.push(
      await renderPost({
        ...post,
        hasTranslation: true,
        originalUrl: `https://zenn.dev/${ZENN_USERNAME}/articles/${slug}`,
      }),
    );
  }
  return posts;
}

export function zennItemsToPosts(items: Parser.Item[]): BlogPost[] {
  return items.flatMap((item) => {
    const url = URL.parse(item.link || "");
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return [];

    const urlParts = item.link?.split("/") || [];
    const id = `zenn-${urlParts[urlParts.length - 1] || item.guid || Date.now().toString()}`;
    const date = item.pubDate
      ? new Date(item.pubDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];

    return {
      id,
      title: item.title || "Untitled",
      excerpt: item.contentSnippet || item.content?.substring(0, 150) || "",
      date,
      tags: item.categories || ["zenn"],
      readTime: "zenn",
      published: true,
      source: "zenn" as const,
      lang: "ja" as const,
      externalUrl: url.href,
    };
  });
}

/**
 * Fetch posts from Zenn RSS feed
 */
export async function fetchZennPosts(): Promise<BlogPost[]> {
  try {
    const parser = new Parser();
    const feed = await parser.parseURL(`https://zenn.dev/${ZENN_USERNAME}/feed`);

    return zennItemsToPosts(feed.items);
  } catch (error) {
    console.error("Failed to fetch Zenn posts:", error);
    return [];
  }
}
