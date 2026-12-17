import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { $ } from "bun";
import matter from "gray-matter";
import { ZENN_URL } from "./blog";

interface ArticleText {
  title: string;
  excerpt: string;
  content: string;
}

async function translateWithCodex(source: ArticleText): Promise<ArticleText> {
  if (!Bun.which("codex")) throw new Error("Install and sign in to Codex CLI to generate missing translations.");
  const input = new Response(JSON.stringify(source));
  const schema = ".agents/skills/translate-article/output.schema.json";
  const prompt = "$translate-article Translate the article JSON from stdin. Return only the translation as JSON.";
  const limits = ["--disable", "shell_tool", "--disable", "multi_agent", "-c", "web_search=disabled"];
  return $`codex exec --ephemeral --sandbox read-only ${limits} --output-schema ${schema} ${prompt} < ${input}`.json();
}

async function zennSource(slug: string) {
  const response = await fetch(`https://zenn.dev/api/articles/${slug}`, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Zenn ${slug}: HTTP ${response.status}`);
  const { article }: { article?: { status: string; path: string; title: string; body_html: string } } =
    await response.json();
  if (
    article?.status !== "published" ||
    article.path !== `${new URL(ZENN_URL).pathname}/articles/${slug}` ||
    !article.body_html
  ) {
    throw new Error(`No published Zenn article for ${slug}`);
  }

  const images = new Map<string, string>();
  const content = new HTMLRewriter()
    .on("img", {
      element(tag) {
        const url = URL.parse(tag.getAttribute("src") ?? "");
        if (url?.origin !== "https://static.zenn.studio") return;
        const name = url.pathname.split("/").pop();
        if (!name || !/^[\w-]+\.(?:gif|png|jpe?g|webp|avif)$/i.test(name)) return;
        const path = `/images/zenn/${slug}/${name}`;
        images.set(path, url.href);
        tag.setAttribute("src", path);
      },
    })
    .transform(article.body_html);
  return { source: { title: article.title, excerpt: "", content }, images };
}

export async function generateTranslations(
  zennPosts: { externalUrl: string; date: string }[],
  directory = "articles",
  translate = translateWithCodex,
) {
  async function generate(path: string, source: ArticleText, date?: string, images = new Map<string, string>()) {
    if (!source.title?.trim() || !source.content.trim()) throw new Error(`Incomplete original for ${path}`);
    console.log(`Translating ${path}`);
    const result = await translate(source);
    if (
      ![result?.title, result?.excerpt, result?.content].every((value) => typeof value === "string" && value.trim())
    ) {
      throw new Error(`Incomplete translation for ${path}`);
    }
    const { title, excerpt, content } = result;
    for (const [image, url] of images) {
      if (!content.includes(image)) throw new Error(`Translation omitted ${image}`);
      const file = join(dirname(directory), image);
      if (await Bun.file(file).exists()) continue;
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`Cannot download ${url}: HTTP ${response.status}`);
      await Bun.write(file, await response.arrayBuffer());
    }
    const metadata = date ? { date, readTime: `${Math.ceil(content.trim().split(/\s+/).length / 200)} min` } : {};
    const markdown = matter.stringify(`\n${content.trim()}\n`, { title, excerpt, ...metadata });
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, markdown, { flag: "wx" });
  }

  for (const filename of new Bun.Glob("*.md").scanSync(directory)) {
    const path = join(directory, "en", filename);
    if (await Bun.file(path).exists()) continue;
    const { data, content } = matter(await Bun.file(join(directory, filename)).text());
    if (data.published === true) await generate(path, { title: data.title, excerpt: data.excerpt ?? "", content });
  }

  for (const { externalUrl, date } of zennPosts) {
    const slug = externalUrl.split("/").pop();
    if (!slug || !/^[a-z0-9_-]+$/.test(slug) || externalUrl !== `${ZENN_URL}/articles/${slug}`) continue;
    const path = join(directory, "en/zenn", `${slug}.md`);
    if (await Bun.file(path).exists()) continue;
    const { source, images } = await zennSource(slug);
    await generate(path, source, date, images);
  }
}
