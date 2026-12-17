# homepage

Source code for [hashiiiii.com](https://hashiiiii.com), a personal website and blog.

Built with [Eleventy (11ty)](https://www.11ty.dev/) v3, [Liquid](https://liquidjs.com/) templates, and TypeScript in strict mode.

## Development

Requires [Bun](https://bun.sh/) 1.4.5 or later. Zenn CLI also requires Node.js 22.12.0 or later.

```bash
bun install
bun run dev
```

| Command | Description |
| --- | --- |
| `bun run dev` | Start the Eleventy site |
| `bun run preview` | Preview local articles with Zenn CLI and reload on save |
| `bun run build` | Build the static site in `_site/` |
| `bun run typecheck` | Check TypeScript types without emitting files |
| `bun run lint` | Check formatting and lint rules with [Biome](https://biomejs.dev/) |
| `bun run format` | Apply Biome fixes and formatting |
| `bun run test` | Run the [Vitest](https://vitest.dev/) suite once |

## Content

### Pages

| Japanese | English | Description |
| --- | --- | --- |
| `/` | `/en/` | Profile, links, products, and blog posts |
| `/blog/[slug]/` | `/en/blog/[slug]/` | Local blog post |
| Zenn original | `/en/blog/zenn-[slug]/` | English translation of a Zenn article |
| `/resume/` | `/en/resume/` | Resume |

Each homepage lists articles in its Blog section (`/#blog` or `/en/#blog`). The header switches between corresponding pages when a translation is available.

### Blog posts

Run `bun run preview` and open [the article list](http://localhost:8000) in a browser. Select an article and save your edits to refresh the preview automatically. Use `bun run preview --port 3000` if port 8000 is busy.

Create Japanese Markdown posts in `articles/` with this front matter:

```yaml
---
title: 'Post Title'
excerpt: 'Short description'
date: 'YYYY-MM-DD'
type: tech
topics: ['TypeScript', 'Eleventy']
readTime: '5 min'
published: false
---
```

The filename determines the URL. For example, `articles/example.md` generates `/blog/example/` when `published` is true. Drafts appear in the preview. Choose `tech` or `idea` for `type`. Zenn CLI may flag missing cover icons or short filenames. These warnings do not prevent local previews.

To add an English translation, write the translated body in `articles/en/` with the same filename and this front matter:

```yaml
---
title: 'English title'
excerpt: 'English description'
---
```

The translation inherits the date and reading time from the Japanese original. Set `published: false` in a translation to keep only the original online. Unpublished or missing originals never produce English pages. Use `bun run dev` to preview the bilingual site.

Store article images in `images/blog/` and reference them as `![Example](/images/blog/example.png)`. Eleventy also serves the old `/public/images/blog/` URLs for existing links.

Posts use [zenn-markdown-html](https://github.com/zenn-dev/zenn-editor) for Zenn-compatible Markdown syntax.

### Zenn posts

The Japanese homepage lists [Zenn](https://zenn.dev/hashiiiii) originals from RSS. The English homepage lists only complete, locally stored translations, so untranslated feed titles never appear there. English pages remain available if the feed is offline or an article ages out.

For `https://zenn.dev/hashiiiii/articles/<slug>`, save the English Markdown in `articles/en/zenn/<slug>.md`. Include `title`, `excerpt`, the original `date` (quoted `YYYY-MM-DD`), and `readTime` in the front matter. Use `published: false` for drafts. Store images in `images/zenn/<slug>/` and use root-relative URLs. Both the language switcher and the Zenn icon on `/en/blog/zenn-<slug>/` point to the Japanese original.

Preserve standalone URLs as separate paragraphs when translating. Zenn renders them as link cards or code embeds, whereas `[label](url)` creates a plain inline link.

## Project structure

| Path | Contents |
| --- | --- |
| `articles/` | Japanese Markdown posts and translations in `en/` |
| `images/blog/`, `images/zenn/` | Article images |
| `lib/` | Blog loading, validation, rendering, RSS fetching, and tests |
| `src/` | Liquid pages, layouts, and partials |
| `src/_data/blog.ts` | Global blog data |
| `src/_data/locales.json`, `src/_data/products.json` | Language settings, profile, and products |
| `src/_data/resume/` | Japanese and English resume data |
| `css/` | Site styles |
| `public/` | Profile image and favicon |
| `_site/` | Generated site |

## Automation

- [GitHub Actions](.github/workflows/ci.yml) runs lint, type checking, tests, a Zenn preview check, and the build for pushes and pull requests to `main`.
- [Renovate](renovate.json) checks the pinned `zenn-cli` development dependency for updates. CI starts the local preview server and checks that it renders the Zenn syntax test article.
- [Vercel](https://vercel.com/) hosts `_site/`. The [deployment workflow](.github/workflows/deploy.yml) supports manual preview and production deployments.
- The [Husky](https://typicode.github.io/husky/) pre-commit hook runs `bun run format`.

## License

[MIT](LICENSE.md)
