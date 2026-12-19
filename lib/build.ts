import { rm } from "node:fs/promises";
import { Liquid } from "liquidjs";
import { fetchZennPosts, loadLocalPosts } from "./blog";

type Site = Map<string, string | Bun.BunFile>;

export async function renderSite(
  zennPosts: Awaited<ReturnType<typeof fetchZennPosts>>,
  { articles = "articles", dev = false } = {},
) {
  const localPosts = await loadLocalPosts(articles);
  if (!dev) {
    const missing = localPosts.filter((post) => !post.hasTranslation).map((post) => `articles/en/${post.id}.md`);
    if (missing.length) throw new Error(`Missing published English translations: ${missing.join(", ")}`);
  }

  const locales = await Bun.file("src/_data/locales.json").json();
  const products = await Bun.file("src/_data/products.json").json();
  const engine = new Liquid({ root: ["src", "src/_includes"], cache: true });
  const site: Site = new Map();

  async function page(lang: string, path: string, template: string, data: object) {
    const url = `${locales[lang].root}${path}`;
    const file = `${url.slice(1)}index.html`;
    if (!/^\/(?:[\w-]+\/)*$/.test(url)) throw new Error(`Invalid page URL: ${url}`);
    if (site.has(file)) throw new Error(`Duplicate page URL: ${url}`);
    const context = { ...data, lang, locales, url };
    const content = await engine.renderFile(template, context);
    site.set(file, await engine.renderFile("layouts/base.liquid", { ...context, content }));
  }

  for (const lang of Object.keys(locales)) {
    const cv = await Bun.file(`src/_data/resume/${lang}.json`).json();
    await page(lang, "", "index.liquid", { home: true, products, blog: { localPosts, zennPosts } });
    await page(lang, "resume/", "resume.liquid", { cv, title: cv.title });
  }
  for (const post of localPosts) {
    await page(post.lang, `blog/${post.id}/`, "blog/post.liquid", { post, title: post.title });
  }

  for (const path of new Bun.Glob("{css,images,public}/**/*").scanSync(".")) {
    site.set(path, Bun.file(path));
  }
  site.set("css/zenn-content.css", Bun.file("node_modules/zenn-content-css/lib/index.css"));
  return site;
}

export async function writeSite(site: Site, root = ".") {
  // Only replace the previous build after every page has rendered successfully.
  const output = `${root}/_site`;
  await rm(output, { recursive: true, force: true });
  await Promise.all(Array.from(site, ([path, file]) => Bun.write(`${output}/${path}`, file)));
}

if (import.meta.main) {
  const site = await renderSite(await fetchZennPosts());
  await writeSite(site);
  console.log(`Wrote ${site.size} files to _site/`);
}
