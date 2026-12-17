# [hashiiiii.com](https://hashiiiii.com)

A bilingual personal site and blog built with Eleventy and Liquid.

## Development

Use the [Bun](https://bun.sh/) version in [`.bun-version`](.bun-version).

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:8080](http://localhost:8080) for Japanese or [/en/](http://localhost:8080/en/) for English. Edit templates in `src/`, styles in `css/`, and profile, product, and resume data in `src/_data/`.

## Writing posts

Create `articles/<slug>.md` with YAML front matter and a Markdown body:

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

Run `bun run preview` to view drafts at [localhost:8000](http://localhost:8000) with the Zenn CLI (requires Node.js 22.12+). Set `published: true` to include the post at `/blog/<slug>/`. Reference images as `/images/blog/<filename>`.

- **English translation:** Use the same filename in `articles/en/`. Provide `title`, `excerpt`, and the translated body. The date and reading time come from the published Japanese original.
- **Zenn translation:** For `https://zenn.dev/hashiiiii/articles/<slug>`, create `articles/en/zenn/<slug>.md` with `title`, `excerpt`, `date`, and `readTime`. Put images in `images/zenn/<slug>/`. Japanese originals are listed from RSS.

Set `published: false` on a translation to exclude it from the site. Check both languages with `bun run dev`.

## Checks

```sh
bun run lint
bun run typecheck
bun test
bun run build
```

Use `bun run format` to apply Biome fixes. The build writes the static site to `_site/`.

After adding a workflow or changing `uses:`, run [`gh actions-lock`](https://github.com/github/gh-actions-lock) and commit `.github/workflows/actions.lock` with the workflow.
