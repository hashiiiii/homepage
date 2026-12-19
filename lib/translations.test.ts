import { expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { readMarkdown } from "./frontmatter";

async function missingArticles(directory: string) {
  const names = new Set(new Bun.Glob("*.md").scanSync(directory));
  for (const path of new Bun.Glob("en/*.md").scanSync(directory)) names.add(basename(path));

  async function read(path: string) {
    const file = Bun.file(path);
    if (await file.exists()) return readMarkdown(path);
  }

  const missing = [];
  for (const name of names) {
    const jaPath = join(directory, name);
    const enPath = join(directory, "en", name);
    const ja = await read(jaPath);
    const en = await read(enPath);
    if (ja?.data.published === true) {
      if (!String(ja.data.title || "").trim() || !ja.content.trim()) missing.push(jaPath);
      if (!en || en.data.published === false || !String(en.data.title || "").trim() || !en.content.trim())
        missing.push(enPath);
    } else if (en?.data.published === true || (!ja && en && en.data.published !== false)) {
      missing.push(jaPath);
    }
  }
  return missing.sort();
}

it("has a Japanese and English file for every published local article", async () => {
  expect(await missingArticles("articles")).toEqual([]);
});

it("reports paths for missing originals and missing, unpublished, or empty translations", async () => {
  const directory = await mkdtemp(join(tmpdir(), "translations-"));
  const published = "---\ntitle: Post\npublished: true\n---\nText";
  const draft = published.replace("true", "false");
  try {
    for (const name of ["missing", "draft", "empty"]) {
      await Bun.write(join(directory, `${name}.md`), published);
    }
    await Bun.write(join(directory, "en/draft.md"), draft);
    await Bun.write(join(directory, "en/empty.md"), "---\ntitle: Empty\n---\n");
    await Bun.write(join(directory, "en/orphan.md"), "---\ntitle: Orphan\n---\nText");
    await Bun.write(join(directory, "hidden.md"), draft);
    await Bun.write(join(directory, "en/hidden.md"), published);
    // Zenn hosts its own originals, so these translations have no local Japanese file.
    await Bun.write(join(directory, "en/zenn/external.md"), published);
    expect(await missingArticles(directory)).toEqual([
      join(directory, "en/draft.md"),
      join(directory, "en/empty.md"),
      join(directory, "en/missing.md"),
      join(directory, "hidden.md"),
      join(directory, "orphan.md"),
    ]);
  } finally {
    await rm(directory, { recursive: true });
  }
});
