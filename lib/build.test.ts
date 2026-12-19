import { afterEach, beforeEach, expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { load } from "cheerio";
import { renderSite, writeSite } from "./build";

let root: string;
let articles: string;
const original = "---\ntitle: 記事\ndate: '2026-01-01'\npublished: true\n---\n本文";
const english = "---\ntitle: Article\nexcerpt: Summary\n---\n**Body**";

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "homepage-"));
  articles = join(root, "articles");
  await Bun.write(join(articles, "example.md"), original);
});

afterEach(async () => {
  await rm(root, { recursive: true });
});

it("writes bilingual pages and assets, removing stale output and excluding drafts", async () => {
  await Bun.write(join(articles, "en/example.md"), english);
  await Bun.write(join(articles, "en/zenn/remote.md"), english);
  await Bun.write(join(articles, "draft.md"), original.replace("true", "false"));
  const stale = join(root, "_site/blog/deleted/index.html");
  await Bun.write(stale, "old");
  const site = await renderSite([], { articles });
  await writeSite(site, root);
  const output = (path: string) => Bun.file(join(root, "_site", path));
  expect(await Bun.file(stale).exists()).toBe(false);
  expect(await output("blog/draft/index.html").exists()).toBe(false);
  for (const [lang, prefix] of Object.entries({ ja: "", en: "en/" })) {
    const home = load(await output(`${prefix}index.html`).text());
    expect(home("body").hasClass("home")).toBe(true);
    expect(home("script:not([src])")).toHaveLength(0);
    expect(home('script[src="/public/analytics.js"]')).toHaveLength(1);
    expect(home(`.posts a[href="/${prefix}blog/example/"]`)).toHaveLength(1);
    expect(await output(`${prefix}blog/example/index.html`).exists()).toBe(true);

    const resume = load(await output(`${prefix}resume/index.html`).text());
    const { educationHeading, education } = await Bun.file(`src/_data/resume/${lang}.json`).json();
    const entries = resume(`h2:contains("${educationHeading}")`).siblings(".timeline-entry");
    expect(entries).toHaveLength(education.length);
    for (const [i, entry] of education.entries()) {
      const item = entries.eq(i);
      expect(item.find(".period").text()).toBe(entry.period);
      expect(item.find("h3").text()).toBe(entry.degree);
      expect(item.find("p").text()).toBe(entry.university);
    }
  }
  const article = load(await output("en/blog/example/index.html").text());
  expect(article("title").text()).toBe("Article | hashiiiii");
  expect(article('meta[name="description"]').attr("content")).toBe("Summary");
  expect(article("a.language").attr("href")).toBe("/blog/example/");
  expect(article(".znc strong").text()).toBe("Body");
  const zenn = load(await output("en/blog/zenn-remote/index.html").text());
  expect(zenn("a.language").attr("href")).toBe("https://zenn.dev/hashiiiii/articles/remote");
  for (const file of ["css/global.css", "css/zenn-content.css", "public/favicon.ico", "public/analytics.js"]) {
    expect(output(file).size).toBeGreaterThan(0);
  }
});

it("requires translations for release but allows a local preview without a language link", async () => {
  await expect(renderSite([], { articles })).rejects.toThrow("articles/en/example.md");
  const dev = await renderSite([], { articles, dev: true });
  const article = load(String(dev.get("blog/example/index.html")));
  expect(article("h1").text()).toBe("記事");
  expect(article('a.language, link[rel="alternate"]')).toHaveLength(0);
});

it("rejects duplicate output paths instead of overwriting a translated post", async () => {
  await Bun.write(join(articles, "en/example.md"), english);
  await Bun.write(join(articles, "zenn-remote.md"), original);
  await Bun.write(join(articles, "en/zenn-remote.md"), english);
  await Bun.write(join(articles, "en/zenn/remote.md"), english);
  await expect(renderSite([], { articles })).rejects.toThrow("Duplicate page URL: /en/blog/zenn-remote/");
});

it("copies only images referenced by rendered pages, including encoded paths and links", async () => {
  const images = join(root, "images");
  for (const file of ["shared image.png", "linked.webp", "draft.gif", "unused.png"]) {
    await Bun.write(join(images, "blog", file), file);
  }
  await Bun.write(join(articles, "example.md"), `${original}\n\n![image](/images/blog/shared%20image.png?v=1#top)`);
  await Bun.write(
    join(articles, "en/example.md"),
    `${english}\n\n[Link](/images/blog/linked.webp)\n\n\`![code](/images/blog/unused.png)\`\n\n![remote](https://example.org/images/blog/unused.png)`,
  );
  await Bun.write(
    join(articles, "draft.md"),
    `${original.replace("true", "false")}\n\n![draft](/images/blog/draft.gif)`,
  );
  const site = await renderSite([], { articles, images });
  expect([...site.keys()].filter((path) => path.startsWith("images/")).sort()).toEqual([
    "images/blog/linked.webp",
    "images/blog/shared image.png",
  ]);
  const stale = join(root, "_site/images/blog/draft.gif");
  await Bun.write(stale, "old");
  await writeSite(site, root);
  expect(await Bun.file(stale).exists()).toBe(false);
  expect(await Bun.file(join(root, "_site/images/blog/shared image.png")).text()).toBe("shared image.png");
  expect(await Bun.file(join(images, "blog/draft.gif")).exists()).toBe(true);
});

it("reports missing images in published articles", async () => {
  await Bun.write(join(articles, "en/example.md"), `${english}\n\n![missing](/images/blog/no-such-image.png)`);
  await expect(renderSite([], { articles })).rejects.toThrow("Missing images: images/blog/no-such-image.png");
});
