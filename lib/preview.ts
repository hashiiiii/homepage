import matter from "@11ty/gray-matter";
import { renderMarkdown } from "./blog";

function page(title: string, body: string) {
  return new Response(
    `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${Bun.escapeHTML(title)}</title>
<link rel="stylesheet" href="/zenn-content.css">
<style>body { max-width: 48rem; margin: 2rem auto; padding: 0 1rem; font: 1rem/1.8 system-ui; }</style>
${body.includes('src="https://embed.zenn.studio/') ? '<script src="https://embed.zenn.studio/js/listen-embed-event.js"></script>' : ""}
<main><h1>${Bun.escapeHTML(title)}</h1>${body}</main>
</html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    },
  );
}

// Read drafts on demand. Never put unpublished pages in the static site.
export function servePreview({ port, root = "." }: { port: number; root?: string }) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    development: false,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/zenn-content.css")
        return new Response(Bun.file("node_modules/zenn-content-css/lib/index.css"));

      // Match known files rather than passing a request path to the filesystem.
      if (pathname.startsWith("/images/")) {
        for (const image of new Bun.Glob("images/**/*").scanSync(root)) {
          if (`/${encodeURI(image)}` === pathname) return new Response(Bun.file(`${root}/${image}`));
        }
      }

      const links = [];
      const articles = [...new Bun.Glob("articles/*.md").scanSync(root)].sort().reverse();
      for (const file of articles) {
        const url = `/${encodeURI(file.slice(0, -3))}`;
        if (pathname !== "/" && pathname !== url) continue;
        const { data, content } = matter(await Bun.file(`${root}/${file}`).text());
        const title = `${data.published === true ? "" : "[下書き] "}${data.title || file}`;
        if (pathname === url) {
          const html = await renderMarkdown(content);
          return page(title, `<a href="/">← 記事一覧</a><article class="znc">${html}</article>`);
        }
        links.push(`<li><a href="${url}">${Bun.escapeHTML(title)}</a></li>`);
      }
      if (pathname === "/") return page("記事プレビュー", `<ul>${links.join("")}</ul>`);
      return new Response("Not found", { status: 404 });
    },
  });
}

if (import.meta.main) {
  const server = servePreview({ port: Number(Bun.env.PORT ?? 8000) });
  console.log(`Preview: ${server.url}`);
}
