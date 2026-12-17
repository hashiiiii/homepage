import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import matter from "gray-matter";
import { loadLocalPosts } from "./blog";
import { generateTranslations } from "./translations";

async function missingArticles(directory: string) {
  const names = new Set(new Bun.Glob("*.md").scanSync(directory));
  for (const path of new Bun.Glob("en/*.md").scanSync(directory)) names.add(basename(path));

  async function read(path: string) {
    const file = Bun.file(path);
    if (await file.exists()) return matter(await file.text());
  }

  const missing = [];
  for (const name of names) {
    const jaPath = join(directory, name);
    const enPath = join(directory, "en", name);
    const ja = await read(jaPath);
    const en = await read(enPath);
    if (ja?.data.published === true) {
      if (!ja.data.title?.trim() || !ja.content.trim()) missing.push(jaPath);
      if (!en || en.data.published === false || !en.data.title?.trim() || !en.content.trim()) missing.push(enPath);
    } else if (en?.data.published === true || (!ja && en && en.data.published !== false)) {
      missing.push(jaPath);
    }
  }
  return missing.sort();
}

it("has a Japanese and English file for every published local article (run bun run build)", async () => {
  expect(await missingArticles("articles")).toEqual([]);
});

describe("translation generation", () => {
  let root: string;
  let directory: string;
  const original = "---\ntitle: 記事\npublished: true\ndate: '2026-01-02'\nreadTime: 3 min\n---\n本文";
  const draft = original.replace("true", "false");
  const english = { title: "Article: an example", excerpt: "Summary", content: "**Body**" };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "translation-"));
    directory = join(root, "articles");
  });
  afterEach(async () => {
    mock.restore();
    await rm(root, { recursive: true });
  });

  it("creates missing translations once, skipping drafts, existing translations and posts without a publish flag", async () => {
    await Bun.write(join(directory, "post.md"), original);
    await Bun.write(join(directory, "draft.md"), draft);
    await Bun.write(join(directory, "unset.md"), "---\ntitle: Unset\n---\nText");
    await Bun.write(join(directory, "edited.md"), original);
    await Bun.write(join(directory, "en/edited.md"), "---\ntitle: Edited\n---\nManual edits");
    const translate = mock(async () => english);
    expect(await missingArticles(directory)).toEqual([join(directory, "en/post.md")]);
    await generateTranslations([], directory, translate);
    await generateTranslations([], directory, translate);
    expect(translate).toHaveBeenCalledTimes(1);
    expect(await missingArticles(directory)).toEqual([]);
    const posts = await loadLocalPosts(directory);
    expect(posts.find((post) => post.lang === "en" && post.id === "post")).toMatchObject({
      title: english.title,
      date: "2026-01-02",
      readTime: "3 min",
      html: expect.stringContaining("<strong>Body</strong>"),
    });
    expect(posts.find((post) => post.lang === "en" && post.id === "edited")?.title).toBe("Edited");
  });

  it("reports both directions of a missing pair and never overwrites a draft translation", async () => {
    await Bun.write(join(directory, "post.md"), original);
    await Bun.write(join(directory, "en/post.md"), draft);
    await Bun.write(join(directory, "en/orphan.md"), "---\ntitle: Orphaned translation\n---\nText");
    await Bun.write(join(directory, "hidden.md"), draft);
    await Bun.write(join(directory, "en/hidden.md"), original);
    await Bun.write(join(directory, "en/zenn/external.md"), original);
    const translate = mock(async () => english);
    await generateTranslations([], directory, translate);
    expect(translate).not.toHaveBeenCalled();
    expect(await missingArticles(directory)).toEqual([
      join(directory, "en/post.md"),
      join(directory, "hidden.md"),
      join(directory, "orphan.md"),
    ]);
  });

  it("does not save incomplete output when the translator fails", async () => {
    await Bun.write(join(directory, "post.md"), original);
    await expect(generateTranslations([], directory, async () => ({ ...english, content: " " }))).rejects.toThrow(
      "Incomplete translation",
    );
    expect(await Bun.file(join(directory, "en/post.md")).exists()).toBe(false);
  });

  it("translates the full Zenn article once and stores its images and publication date", async () => {
    await Bun.write(join(directory, "draft.md"), draft);
    const feed = [{ externalUrl: "https://zenn.dev/hashiiiii/articles/example", date: "2026-01-03" }];
    const fetchMock = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        Response.json({
          article: {
            status: "published",
            path: "/hashiiiii/articles/example",
            title: "本題",
            body_html: '<p>本文</p><img src="https://static.zenn.studio/user-upload/image.png">',
          },
        }),
      )
      .mockResolvedValueOnce(new Response("image data"));
    const translate = mock(async ({ content }: { content: string }) => {
      expect(content).toContain("<p>本文</p>");
      expect(content).toContain("/images/zenn/example/image.png");
      return { ...english, content: "Text\n\n![Image](/images/zenn/example/image.png)" };
    });
    await generateTranslations(feed, directory, translate);
    await generateTranslations(feed, directory, translate);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(translate).toHaveBeenCalledTimes(1);
    expect(await Bun.file(join(root, "images/zenn/example/image.png")).text()).toBe("image data");
    expect((await loadLocalPosts(directory))[0]).toMatchObject({
      date: feed[0].date,
      originalUrl: feed[0].externalUrl,
    });
  });
});
