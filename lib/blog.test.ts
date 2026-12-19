import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLocalPosts, parseZennFeed } from "./blog";
import { readMarkdown } from "./frontmatter";

describe("loadLocalPosts", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "articles-"));
  });
  afterEach(async () => {
    await rm(directory, { recursive: true });
  });

  function write(name: string, article: string) {
    return Bun.write(join(directory, name), article);
  }

  it("parses YAML with a BOM and CRLF without consuming separators in the Markdown body", async () => {
    const content = "\r\nText\r\n---\r\nMore";
    await write("post.md", `\uFEFF---\r\ntitle: 'A: B'\r\ntopics: [one, two]\r\npublished: true\r\n---\r\n${content}`);
    expect(await readMarkdown(join(directory, "post.md"))).toEqual({
      data: { title: "A: B", topics: ["one", "two"], published: true },
      content,
    });
    await write("no-header.md", content);
    expect(await readMarkdown(join(directory, "no-header.md"))).toEqual({ data: {}, content });
  });

  it.each([
    ["missing closing ---", "---\ntitle: Post\n"],
    ["invalid YAML", "---\ntitle: [Post\n---\nText"],
    ["YAML mapping", "---\n- Post\n---\nText"],
    ["published must be true or false", "---\npublished: 'false'\n---\nText"],
  ])("rejects malformed front matter: %s", async (error, text) => {
    await write("invalid.md", text);
    await expect(loadLocalPosts(directory)).rejects.toThrow(error);
  });

  it("inherits the original date and reading time but renders the translation’s title, excerpt and body", async () => {
    await write("post.md", "---\ntitle: 記事\ndate: '2026-01-01'\nreadTime: 3 min\npublished: true\n---\n本文");
    await write(
      "en/post.md",
      "---\ntitle: Article\nexcerpt: Summary\ndate: '2026-01-02'\nreadTime: 9 min\n---\n**Text**[^1]\n\n[^1]: Note",
    );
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
    expect(english?.html).toContain("Note");
  });

  it("never publishes drafts, orphaned translations or links to missing translations", async () => {
    const published = "---\ntitle: Post\npublished: true\n---\nText";
    const draft = published.replace("true", "false");
    await write("unset.md", "---\ntitle: Missing publication flag\n---\nText");
    await write("draft.md", draft);
    await write("en/draft.md", published);
    await write("en/orphan.md", published);
    await write("new.md", published);
    await write("partial.md", published);
    await write("en/partial.md", draft);
    const posts = await loadLocalPosts(directory);
    expect(posts.map((post) => post.id).sort()).toEqual(["new", "partial"]);
    expect(posts.every((post) => post.lang === "ja" && !post.hasTranslation)).toBe(true);
  });

  it("renders published English Zenn posts without needing a feed entry or a local original", async () => {
    const article = "---\ntitle: Example\ndate: '2025-01-05'\npublished: true\n---\n**Body**";
    await write("en/zenn/example.md", article);
    await write("en/zenn/draft.md", article.replace("true", "false"));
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
  });

  it.each([
    ["content is required", "---\ntitle: Post\n---\n\n"],
    ["title is required", "---\ntitle: ' '\n---\nText"],
    ["date must be in YYYY-MM-DD format", "---\ntitle: Post\ndate: '01/02/2026'\n---\nText"],
  ])("rejects invalid articles: %s", async (message, article) => {
    await write("post.md", article.replace("---\n", "---\npublished: true\n"));
    await expect(loadLocalPosts(directory)).rejects.toThrow(`[post] ${message}`);
  });
});

describe("parseZennFeed", () => {
  it("handles an empty feed", () => {
    expect(parseZennFeed("<rss><channel><title>Feed</title></channel></rss>")).toEqual([]);
  });

  it("skips invalid dates and unsafe links without dropping other articles", () => {
    const posts = parseZennFeed(`
      <rss version="2.0"><channel>
        <item><title>HTTPS</title><link>https://zenn.dev/article</link></item>
        <item><title>HTTP</title><link>http://example.com/article</link></item>
        <item><title>Script</title><link>JaVaScRiPt:alert(1)</link></item>
        <item><title>Obfuscated</title><link>java&#9;script:alert(1)</link></item>
        <item><title>Data</title><link>data:text/html,unsafe</link></item>
        <item><title>Relative</title><link>/article</link></item>
        <item><title>Invalid</title><link>https://</link></item>
        <item><title>Missing</title></item>
        <item><link>https://example.com/invalid-date</link><pubDate>invalid</pubDate></item>
      </channel></rss>`);
    expect(posts.map((post) => post.externalUrl)).toEqual(["https://zenn.dev/article", "http://example.com/article"]);
  });
});
