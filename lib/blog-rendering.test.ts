import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import matter from "gray-matter";
import { Liquid } from "liquidjs";
import markdownToHtml from "zenn-markdown-html";
import locales from "../src/_data/locales.json";
import { parseZennFeed } from "./blog";

const engine = new Liquid({ root: "src/_includes" });

describe("blog list", () => {
  it("escapes feed titles and links and does not render tags", async () => {
    const zennPosts = parseZennFeed(`
      <rss version="2.0"><channel><title>Feed</title><link>https://zenn.dev/hashiiiii</link>
        <item>
          <title><![CDATA[<img src=x onerror="alert(1)"> & news]]></title>
          <link>https://zenn.dev/hashiiiii/articles/example?x=1&amp;y=2</link>
          <pubDate>Thu, 22 Oct 2026 00:00:00 GMT</pubDate>
          <category><![CDATA[x' onmouseover='alert(2)]]></category>
        </item>
      </channel></rss>`);
    const $ = load(await engine.renderFile("posts.liquid", { blog: { localPosts: [], zennPosts }, lang: "ja" }));

    expect($(".posts time").attr("datetime")).toBe("2026-10-22");
    expect($(".posts a").text().trim()).toBe('<img src=x onerror="alert(1)"> & news');
    expect($(".posts a").children(":not(svg)")).toHaveLength(0);
    expect($("[onmouseover], [onerror], img, [data-tags], button")).toHaveLength(0);
    expect($(".posts a").attr("href")).toBe("https://zenn.dev/hashiiiii/articles/example?x=1&y=2");
  });

  it.each([
    ["ja", "/", "記事", "外部記事", "https://zenn.dev/hashiiiii/articles/example"],
    ["en", "/en/", "Article", "Translated article", "/en/blog/zenn-example/"],
  ])(
    "shows a single %s link per article and marks only Zenn posts with an icon",
    async (lang, root, title, zennTitle, href) => {
      const originalUrl = "https://zenn.dev/hashiiiii/articles/example";
      const blog = {
        localPosts: [
          { id: "zenn-example", lang: "en", title: "Translated article", date: "2026-01-01", originalUrl },
          { id: "example", lang: "ja", title: "記事", date: "2026-02-01" },
          { id: "example", lang: "en", title: "Article", date: "2026-02-01" },
        ],
        zennPosts: [{ title: "外部記事", lang: "ja", date: "2026-01-01", externalUrl: originalUrl }],
      };
      const $ = load(await engine.renderFile("posts.liquid", { blog, lang, root }));
      const links = $(".posts a");
      expect(links).toHaveLength(2);
      expect(links.first().text()).toBe(title);
      expect(links.first().attr("href")).toBe(`${root}blog/example/`);
      expect(links.first().find("svg")).toHaveLength(0);
      expect(links.last().text().trim()).toBe(zennTitle);
      expect(links.last().attr("href")).toBe(href);
      expect(links.last().attr("hreflang")).toBe(lang);
      expect(links.last().find('svg[role="img"][aria-label="Zenn"]')).toHaveLength(1);
      expect($(".posts").text()).not.toContain("(Zenn)");
    },
  );

  it("never falls back to a Japanese feed title on the English homepage", async () => {
    const blog = { localPosts: [], zennPosts: [{ lang: "ja", title: "未翻訳", externalUrl: "https://zenn.dev/" }] };
    const $ = load(await engine.renderFile("posts.liquid", { blog, lang: "en", root: "/en/" }));
    expect($(".posts li")).toHaveLength(0);
  });
});

describe("article", () => {
  const { content } = matter(readFileSync("src/blog/post.liquid", "utf8"));

  it.each([
    ["ja", "脚注"],
    ["en", "Footnotes"],
  ])("localizes only the footnote heading in %s", async (lang, heading) => {
    const html = await markdownToHtml("脚注[^1]\n\n[^1]: Note");
    const $ = load(await engine.parseAndRender(content, { post: { html }, lang, locales }));
    expect($(".footnotes-title").text()).toBe(heading);
    expect($(".znc p").first().text()).toContain("脚注");
  });

  it.each([
    ["ja", "", 0],
    ["en", "", 1],
    ["en", "https://zenn.dev/hashiiiii/articles/example", 1],
  ] as const)("shows the translation notice only on English articles (%s, %s)", async (lang, originalUrl, count) => {
    const $ = load(await engine.parseAndRender(content, { lang, locales, post: { originalUrl } }));
    expect($(".meta p").filter((_, p) => $(p).text() === "Translated from Japanese using an LLM.")).toHaveLength(count);
  });

  it("links the Zenn icon to the Japanese original on translated Zenn posts", async () => {
    const originalUrl = "https://zenn.dev/hashiiiii/articles/example";
    const $ = load(await engine.parseAndRender(content, { post: { originalUrl } }));
    const link = $(".meta a");
    expect(link.attr("href")).toBe(originalUrl);
    expect(link.attr("hreflang")).toBe("ja");
    expect(link.attr("aria-label")).toBe("Original on Zenn");
    expect(link.text().trim()).toBe("");
    expect(link.find('svg[aria-hidden="true"]')).toHaveLength(1);
  });

  it("omits the source link on local posts", async () => {
    const $ = load(await engine.parseAndRender(content, { post: {} }));
    expect($(".meta a, .meta svg")).toHaveLength(0);
  });
});
