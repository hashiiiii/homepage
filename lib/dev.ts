import { existsSync, watch } from "node:fs";
import { parseArgs } from "node:util";
import { fetchZennPosts } from "./blog";
import { renderSite } from "./build";

const { values } = parseArgs({ options: { port: { type: "string" } } });
const zennPosts = await fetchZennPosts();
const render = () => renderSite(zennPosts, { dev: true });
let site = await render();

const reload = `<script>new WebSocket("ws://" + location.host + "/__reload").onmessage = () => location.reload()</script>`;
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(values.port ?? Bun.env.PORT ?? 8080),
  development: false,
  fetch(request, server) {
    const { pathname, search } = new URL(request.url);
    if (pathname === "/__reload" && server.upgrade(request)) return;

    // Only serve files from this render, never arbitrary paths on disk.
    let path: string;
    try {
      path = decodeURIComponent(pathname.slice(1));
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    if (path && !path.endsWith("/") && site.has(`${path}/index.html`)) {
      return new Response(null, { status: 301, headers: { Location: `${pathname}/${search}` } });
    }
    const file = site.get(!path || path.endsWith("/") ? `${path}index.html` : path);
    if (!file || (typeof file !== "string" && (!file.name || !existsSync(file.name)))) {
      return new Response("Not found", { status: 404 });
    }
    if (typeof file !== "string") return new Response(file);
    return new Response(file.replace("</body>", `${reload}</body>`), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  },
  websocket: {
    open(ws) {
      ws.subscribe("reload");
    },
    message() {},
  },
});
console.log(`Serving ${server.url}`);

// Coalesce editor events and serialize renders so a slower build cannot overwrite a newer one.
let pending = Promise.resolve();
let timer: Timer;
function rebuild() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    pending = pending
      .then(async () => {
        site = await render();
        server.publish("reload", "reload");
      })
      .catch((error) => console.error(error));
  }, 75);
}
for (const dir of ["src", "articles", "css", "images", "public"]) {
  watch(dir, { recursive: true }, rebuild);
}
