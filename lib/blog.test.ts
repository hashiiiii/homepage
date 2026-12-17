import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLocalPosts, validatePost } from "./blog";

describe("loadLocalPosts", () => {
  it("inherits the original metadata but renders the translation’s title, excerpt and body", async () => {
    const directory = await mkdtemp(join(tmpdir(), "articles-"));
    try {
      await mkdir(join(directory, "en"));
      const original = "---\ntitle: 記事\ndate: '2026-01-01'\nreadTime: 3 min\npublished: true\n---\n本文";
      const translation = "---\ntitle: Article\nexcerpt: Summary\n---\n**Text**[^1]\n\n[^1]: Note";
      await Bun.write(join(directory, "post.md"), original);
      await Bun.write(join(directory, "en/post.md"), translation);
      const posts = await loadLocalPosts(directory);
      expect(posts).toHaveLength(2);
      expect(posts.find((post) => post.lang === "ja")).toMatchObject({ title: "記事", hasTranslation: true });
      const english = posts.find((post) => post.lang === "en");
      expect(english).toMatchObject({
        id: "post",
        title: "Article",
        excerpt: "Summary",
        date: "2026-01-01",
        readTime: "3 min",
        hasTranslation: true,
      });
      expect(english?.html).toContain("<strong>Text</strong>");
      expect(english?.html).toContain("Footnotes");
    } finally {
      await rm(directory, { recursive: true });
    }
  });

  it("never publishes drafts, orphaned translations or links to missing translations", async () => {
    const directory = await mkdtemp(join(tmpdir(), "articles-"));
    try {
      await mkdir(join(directory, "en"));
      const published = "---\ntitle: Post\npublished: true\n---\nText";
      const draft = published.replace("true", "false");
      await Bun.write(join(directory, "draft.md"), draft);
      await Bun.write(join(directory, "en/draft.md"), published);
      await Bun.write(join(directory, "en/orphan.md"), published);
      await Bun.write(join(directory, "new.md"), published);
      await Bun.write(join(directory, "partial.md"), published);
      await Bun.write(join(directory, "en/partial.md"), draft);
      const posts = await loadLocalPosts(directory);
      expect(posts.map((post) => post.id).sort()).toEqual(["new", "partial"]);
      expect(posts.every((post) => post.lang === "ja" && !post.hasTranslation)).toBe(true);
    } finally {
      await rm(directory, { recursive: true });
    }
  });

  it("renders published English Zenn posts without needing a feed entry or a local original", async () => {
    const directory = await mkdtemp(join(tmpdir(), "articles-"));
    try {
      await mkdir(join(directory, "en/zenn"), { recursive: true });
      const article = "---\ntitle: Example\ndate: '2025-01-05'\npublished: true\n---\n**Body**";
      await Bun.write(join(directory, "en/zenn/example.md"), article);
      await Bun.write(join(directory, "en/zenn/draft.md"), article.replace("true", "false"));
      const posts = await loadLocalPosts(directory);
      expect(posts).toHaveLength(1);
      expect(posts[0]).toMatchObject({
        id: "zenn-example",
        lang: "en",
        title: "Example",
        date: "2025-01-05",
        hasTranslation: true,
        originalUrl: "https://zenn.dev/hashiiiii/articles/example",
      });
      expect(posts[0].html).toContain("<strong>Body</strong>");
    } finally {
      await rm(directory, { recursive: true });
    }
  });

  it("should expose article topics as blog tags", async () => {
    const posts = await loadLocalPosts();
    expect(posts.some((post) => post.tags.length > 0)).toBe(true);
  });

  it("should have required fields on each post", async () => {
    const posts = await loadLocalPosts();
    for (const post of posts) {
      expect(post.id).toBeTruthy();
      expect(post.title).toBeTruthy();
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Array.isArray(post.tags)).toBe(true);
      expect(post.html).toBeTruthy();
      expect(post.source).toBe("local");
    }
  });

  it("should reject whitespace-only content as missing", () => {
    // gray-matter returns "\n" for a markdown file that has front matter but no
    // body. That is truthy, so a naive `!content` check lets the post through
    // and markdownToHtml renders it to an empty string.
    const errors = validatePost({
      id: "draft",
      lang: "ja",
      title: "Draft",
      excerpt: "",
      content: "\n",
      html: "",
      date: "2026-06-21",
      tags: [],
      readTime: "5 min",
      published: false,
      source: "local",
    });
    expect(errors).toContain("[draft] content is required");
  });

  it("should convert markdown to HTML via zenn-markdown-html", async () => {
    const posts = await loadLocalPosts();
    const postWithContent = posts.find((p) => p.html.length > 0);
    expect(postWithContent).toBeDefined();
    expect(postWithContent?.html).toContain("<");
  });
});
