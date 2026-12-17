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
    return { localPosts, zennPosts };
  });

  return { dir: { input: "src" }, templateFormats: ["liquid"] };
}
