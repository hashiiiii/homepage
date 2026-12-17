import { load } from "cheerio";
import { Liquid } from "liquidjs";
import Parser from "rss-parser";
import { describe, expect, it } from "vitest";
import { zennItemsToPosts } from "./blog";

const engine = new Liquid({ root: "src/_includes" });

describe("blog list", () => {
  it("escapes feed titles and links and does not render tags", async () => {
    const feed = await new Parser().parseString(`
      <rss version="2.0"><channel><title>Feed</title><link>https://zenn.dev/hashiiiii</link>
        <item>
          <title><![CDATA[<img src=x onerror="alert(1)"> & news]]></title>
          <link>https://zenn.dev/hashiiiii/articles/example?x=1&amp;y=2</link>
          <pubDate>Thu, 22 Oct 2026 00:00:00 GMT</pubDate>
          <category><![CDATA[x' onmouseover='alert(2)]]></category>
        </item>
      </channel></rss>`);
    const posts = zennItemsToPosts(feed.items);
    const $ = load(await engine.renderFile("posts.liquid", { posts, lang: "ja" }));

    expect($(".posts a").text()).toBe('<img src=x onerror="alert(1)"> & news');
    expect($(".posts a").children()).toHaveLength(0);
    expect($("[onmouseover], [onerror], img, [data-tags], button")).toHaveLength(0);
    expect($(".posts a").attr("href")).toBe("https://zenn.dev/hashiiiii/articles/example?x=1&y=2");
  });

  it.each([
    ["ja", "/", "記事", "外部記事", "https://zenn.dev/hashiiiii/articles/example"],
    ["en", "/en/", "Article", "Translated article", "/en/blog/zenn-example/"],
  ])("shows a single %s link per article and keeps the Zenn label", async (lang, root, title, zennTitle, href) => {
    const originalUrl = "https://zenn.dev/hashiiiii/articles/example";
    const posts = [
      { id: "example", lang: "ja", title: "記事" },
      { id: "example", lang: "en", title: "Article" },
      ...zennItemsToPosts([{ title: "外部記事", link: originalUrl }]),
      { id: "zenn-example", lang: "en", title: "Translated article", originalUrl },
    ];
    const $ = load(await engine.renderFile("posts.liquid", { posts, lang, root }));
    const links = $(".posts a");
    expect(links).toHaveLength(2);
    expect(links.first().text()).toBe(title);
    expect(links.first().attr("href")).toBe(`${root}blog/example/`);
    expect(links.last().text()).toBe(zennTitle);
    expect(links.last().attr("href")).toBe(href);
    expect(links.last().attr("hreflang")).toBe(lang);
    expect($(".posts small").text()).toBe("(Zenn)");
  });

  it("never falls back to a Japanese feed title on the English index", async () => {
    const posts = zennItemsToPosts([{ title: "未翻訳", link: "https://zenn.dev/hashiiiii/articles/new" }]);
    const $ = load(await engine.renderFile("posts.liquid", { posts, lang: "en", root: "/en/" }));
    expect($(".posts li")).toHaveLength(0);
  });

  it("omits feed entries with unsafe or invalid link schemes", async () => {
    const feed = await new Parser().parseString(`
      <rss version="2.0"><channel><title>Feed</title><link>https://zenn.dev/hashiiiii</link>
        <item><title>HTTPS</title><link>https://zenn.dev/article</link></item>
        <item><title>HTTP</title><link>http://example.com/article</link></item>
        <item><title>Script</title><link>JaVaScRiPt:alert(1)</link></item>
        <item><title>Obfuscated</title><link>java&#9;script:alert(1)</link></item>
        <item><title>Data</title><link>data:text/html,unsafe</link></item>
        <item><title>Relative</title><link>/article</link></item>
        <item><title>Invalid</title><link>https://</link></item>
        <item><title>Missing</title></item>
      </channel></rss>`);

    expect(zennItemsToPosts(feed.items).map((post) => post.externalUrl)).toEqual([
      "https://zenn.dev/article",
      "http://example.com/article",
    ]);
  });
});
