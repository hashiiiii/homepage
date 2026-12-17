import type UserConfig from "@11ty/eleventy/UserConfig";
import { fetchZennPosts, loadLocalPosts } from "./lib/blog";
import { generateTranslations } from "./lib/translations";

export default function (config: UserConfig) {
  config.addPassthroughCopy("public");
  config.addPassthroughCopy("images");
  config.addPassthroughCopy("css");
  config.addPassthroughCopy({
    "node_modules/zenn-content-css/lib/index.css": "css/zenn-content.css",
  });

  config.addWatchTarget("articles/");
  let feed: ReturnType<typeof fetchZennPosts>;
  config.on("eleventy.before", async ({ runMode }: { runMode: string }) => {
    feed = fetchZennPosts();
    // Zenn images must exist before Eleventy starts copying assets.
    if (runMode === "build" && !process.env.CI && !process.env.VERCEL) {
      await generateTranslations(await feed);
    }
  });
  config.addGlobalData("blog", async () => {
    const [localPosts, zennPosts] = await Promise.all([loadLocalPosts(), feed]);
    return { localPosts, zennPosts };
  });

  return { dir: { input: "src" }, templateFormats: ["liquid"] };
}
