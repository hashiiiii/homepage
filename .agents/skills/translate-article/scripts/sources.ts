import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fetchZennPosts, ZENN_URL } from "../../../../lib/blog";
import { readMarkdown } from "../../../../lib/frontmatter";

function zennSlug(url: string) {
  const slug = url.split("/").pop();
  if (slug && /^[a-z0-9_-]+$/.test(slug) && url === `${ZENN_URL}/articles/${slug}`) return slug;
}

async function listMissing() {
  for (const name of new Bun.Glob("*.md").scanSync("articles")) {
    if (await Bun.file(`articles/en/${name}`).exists()) continue;
    const path = `articles/${name}`;
    if ((await readMarkdown(path)).data.published === true) console.log(path);
  }

  for (const { externalUrl } of await fetchZennPosts()) {
    const slug = zennSlug(externalUrl);
    if (slug && !(await Bun.file(`articles/en/zenn/${slug}.md`).exists())) console.log(externalUrl);
  }
}

async function prepareZenn(url: string, directory: string) {
  const slug = zennSlug(url);
  if (!slug) throw new Error(`Expected an article URL under ${ZENN_URL}/articles/`);
  const response = await fetch(`https://zenn.dev/api/articles/${slug}`, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Zenn ${slug}: HTTP ${response.status}`);
  const {
    article,
  }: { article?: { status: string; path: string; title: string; body_html: string; published_at: string } } =
    await response.json();
  if (article?.status !== "published" || article.path !== new URL(url).pathname || !article.body_html) {
    throw new Error(`No published Zenn article for ${slug}`);
  }

  const images = new Map<string, string>();
  const content = new HTMLRewriter()
    .on("img", {
      element(tag) {
        const image = URL.parse(tag.getAttribute("src") ?? "");
        if (image?.origin !== "https://static.zenn.studio") return;
        const name = image.pathname.split("/").pop();
        if (!name || !/^[\w-]+\.(?:gif|png|jpe?g|webp|avif)$/i.test(name)) return;
        images.set(name, image.href);
        tag.setAttribute("src", `/images/zenn/${slug}/${name}`);
      },
    })
    .transform(article.body_html);

  const date = new Date(article.published_at).toISOString().slice(0, 10);
  for (const [name, src] of images) {
    const image = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(30000) });
    if (!image.ok) throw new Error(`Cannot download ${src}: HTTP ${image.status}`);
    await writeFile(join(directory, name), new Uint8Array(await image.arrayBuffer()), { flag: "wx" });
  }
  await writeFile(join(directory, "source.json"), JSON.stringify({ title: article.title, date, content }), {
    flag: "wx",
  });
}

const args = Bun.argv.slice(2);
if (args.length === 0) await listMissing();
else if (args.length === 2) await prepareZenn(args[0], args[1]);
else throw new Error("Pass a Zenn article URL and an empty staging directory.");
