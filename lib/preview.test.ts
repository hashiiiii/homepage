import { expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLocalPosts } from "./blog";
import { servePreview } from "./preview";

it("previews drafts and local images on loopback without publishing them", async () => {
  const root = await mkdtemp(join(tmpdir(), "preview-"));
  const server = servePreview({ root, port: 0 });
  const get = (path: string) => fetch(new URL(path, server.url));
  try {
    const file = join(root, "articles/draft.md");
    const draft = "---\ntitle: '<draft>'\npublished: false\n---\n:::message\n**Text**\n:::";
    await Bun.write(file, draft);
    await Bun.write(join(root, "images/blog/test image.png"), "image");

    expect(server.hostname).toBe("127.0.0.1");
    expect(await (await get("/")).text()).toContain('href="/articles/draft">[下書き] &lt;draft&gt;');
    const html = await (await get("/articles/draft")).text();
    expect(html).toContain('<article class="znc">');
    expect(html).toContain("<strong>Text</strong>");
    expect(html).not.toContain(":::message");
    expect((await get("/zenn-content.css")).ok).toBe(true);
    expect(await (await get("/images/blog/test%20image.png")).text()).toBe("image");
    expect((await get("/articles/draft.md")).status).toBe(404);
    expect((await get("/images/..%2Farticles%2Fdraft.md")).status).toBe(404);
    await Bun.write(file, draft.replace("Text", "Edited"));
    expect(await (await get("/articles/draft")).text()).toContain("<strong>Edited</strong>");
    expect(await loadLocalPosts(join(root, "articles"))).toEqual([]);
  } finally {
    server.stop(true);
    await rm(root, { recursive: true });
  }
});
