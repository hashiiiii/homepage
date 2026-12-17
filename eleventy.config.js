export default function (eleventyConfig) {
  // トップレベルディレクトリ (src) の外にあるため
  // _site 配下にコピーされるよう別途に設定が必要
  eleventyConfig.addPassthroughCopy("public");
  eleventyConfig.addPassthroughCopy("images");
  // Keep existing links to article images working after the move to /images/.
  eleventyConfig.addPassthroughCopy({ "images/blog": "public/images/blog" });
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy({
    "node_modules/zenn-content-css/lib/index.css": "css/zenn-content.css",
  });

  // _data 配下の .ts データファイルを読み込むために必須
  // また 11ty はデフォルトで Node.js で動作するため
  // bunx --bun で実行しないと .ts を解釈できず import() でエラーになる
  eleventyConfig.addDataExtension("ts", {
    parser: async (_, path) => (await import(path)).default(),
  });

  eleventyConfig.addWatchTarget("articles/");

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    htmlTemplateEngine: "liquid",
  };
}
