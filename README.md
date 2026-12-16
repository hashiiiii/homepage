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

| Route | Description |
| --- | --- |
| `/` | Landing page |
| `/blog` | Blog index with tag filtering |
| `/blog/[slug]` | Local blog post |
| `/resume` | Resume |

### Blog posts

Run `bun run preview` and open [the article list](http://localhost:8000) in a browser. Select an article and save your edits to refresh the preview automatically. Use `bun run preview --port 3000` if port 8000 is busy.

Create Markdown posts in `articles/` with this front matter:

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

The homepage uses the filename for the URL and `topics` for tag filters. For example, `articles/example.md` generates `/blog/example/` when `published` is true. Drafts appear in the preview. Choose `tech` or `idea` for `type`. Zenn CLI may flag missing cover icons or short filenames. These warnings do not prevent local previews.

Store article images in `images/blog/` and reference them as `![Example](/images/blog/example.png)`. Eleventy also serves the old `/public/images/blog/` URLs for existing links.

Posts use [zenn-markdown-html](https://github.com/zenn-dev/zenn-editor) for Zenn-compatible Markdown syntax.
The build fetches articles from [Zenn](https://zenn.dev/hashiiiii) via RSS and lists them alongside local posts, newest first.
Zenn entries link to the original articles.

## Project structure

| Path | Contents |
| --- | --- |
| `articles/` | Local Markdown posts |
| `images/blog/` | Article images |
| `lib/` | Blog loading, validation, rendering, RSS fetching, and tests |
| `src/` | Liquid pages, layouts, and partials |
| `src/_data/blog.ts` | Global blog data |
| `src/_data/resume.json` | Resume data |
| `css/` | Site styles |
| `public/` | Images and favicons |
| `_site/` | Generated site |

## Automation

- [GitHub Actions](.github/workflows/ci.yml) runs lint, type checking, tests, a Zenn preview check, and the build for pushes and pull requests to `main`.
- [Renovate](renovate.json) checks the pinned `zenn-cli` development dependency for updates. CI starts the local preview server and checks that it renders the Zenn syntax test article.
- [Vercel](https://vercel.com/) hosts `_site/`. The [deployment workflow](.github/workflows/deploy.yml) supports manual preview and production deployments.
- The [Husky](https://typicode.github.io/husky/) pre-commit hook runs `bun run format`.

## License

[MIT](LICENSE.md)
