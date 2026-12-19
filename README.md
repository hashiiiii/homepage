# [hashiiiii.com](https://hashiiiii.com)

A bilingual personal site and blog built with Bun and LiquidJS.

## Development

Use the [Bun](https://bun.sh/) version in [`.bun-version`](.bun-version). [bunfig.toml](bunfig.toml) runs CLI tools with Bun, so local development does not require a separate Node.js installation.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [127.0.0.1:8080](http://127.0.0.1:8080) for Japanese or [/en/](http://127.0.0.1:8080/en/) for English. Use `bun run dev --port=8081` to change the port.

The dev server renders pages in memory and reloads the browser when `src/`, `articles/`, `css/`, `images/`, or `public/` changes. Edit Liquid templates in `src/` and profile, product, and resume data in `src/_data/`.

## Writing posts

Create `articles/<slug>.md` with YAML front matter and a Markdown body. Bun parses the YAML between the opening and closing `---` lines. Use a boolean (not a quoted string) for `published`. Use letters (a–z), digits, hyphens, and underscores in slugs:

```yaml
---
title: 'Post title'
excerpt: 'Short description'
date: 'YYYY-MM-DD'
type: tech
topics: ['TypeScript']
readTime: '5 min'
published: false
---
```

Run `bun run preview` and open [127.0.0.1:8000](http://127.0.0.1:8000) to preview Japanese articles, including drafts, with the same Zenn Markdown renderer as the site. Refresh to see edits. Reference images as `/images/blog/<filename>`.

If port 8000 is in use, set `PORT` (e.g. `PORT=8001 bun run preview`). The preview server listens only on loopback and never writes to `_site/`. `bun run dev` and `bun run build` exclude drafts.

Set `published: true` when the Japanese post is ready. Write the English version in `articles/en/<slug>.md` with a title, an excerpt, and a Markdown body. It inherits the date and reading time from the Japanese post.

Only files under `images/` referenced by the rendered pages are included in the site. Missing local images fail the production build. Draft images remain available in `bun run preview`. Use `public/` for files that must always be published, even without a link.

The skill also finds posts in the Zenn RSS feed. It saves translations in `articles/en/zenn/<slug>.md` and images in `images/zenn/<slug>/`.

Preview the result with `bun run dev` and commit the Markdown and any new images together. Both `bun test` and `bun run build` fail if a published local post lacks a published English version. The build reads existing files and runs independently of Codex.

## Checks

```sh
bun run lint
bun run typecheck
bun test
bun run build
```

Use `bun run format` to apply Biome fixes. The build renders both languages with [lib/build.ts](lib/build.ts) and replaces `_site/`, including static assets.

After adding a workflow or changing `uses:`, run [`gh actions-lock`](https://github.com/github/gh-actions-lock) and commit `.github/workflows/actions.lock` with the workflow.
