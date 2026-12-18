import type UserConfig from "@11ty/eleventy/UserConfig";
import { fetchZennPosts, loadLocalPosts } from "./lib/blog";

export default function (config: UserConfig) {
  config.addPassthroughCopy("public");
  config.addPassthroughCopy("images");
  config.addPassthroughCopy("css");
  config.addPassthroughCopy({
    "node_modules/zenn-content-css/lib/index.css": "css/zenn-content.css",
  });

  config.addWatchTarget("articles/");
  config.addGlobalData("blog", async () => {
    const [localPosts, zennPosts] = await Promise.all([loadLocalPosts(), fetchZennPosts()]);
    if (process.env.ELEVENTY_RUN_MODE === "build") {
      const missing = localPosts.filter((post) => !post.hasTranslation).map((post) => `articles/en/${post.id}.md`);
      if (missing.length) throw new Error(`Missing published English translations: ${missing.join(", ")}`);
    }
    return { localPosts, zennPosts };
  });

  return { dir: { input: "src" }, templateFormats: ["liquid"] };
}
