# [hashiiiii.com](https://hashiiiii.com)

A bilingual personal site and blog built with Eleventy and Liquid.

## Development

Use the [Bun](https://bun.sh/) version in [`.bun-version`](.bun-version).

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:8080](http://localhost:8080) for Japanese or [/en/](http://localhost:8080/en/) for English.  
Edit templates in `src/`, styles in `css/`, and profile, product, and resume data in `src/_data/`.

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

Run `bun run preview` to view drafts at [localhost:8000](http://localhost:8000) with the Zenn CLI (requires Node.js 22.12+).  
Reference images as `/images/blog/<filename>`.

Set `published: true` when the Japanese post is ready. Write the English version in `articles/en/<slug>.md` with a title, an excerpt, and a Markdown body. It inherits the date and reading time from the Japanese post.

The skill also finds posts in the Zenn RSS feed. It saves translations in `articles/en/zenn/<slug>.md` and images in `images/zenn/<slug>/`.

Preview the result with `bun run dev` and commit the Markdown and any new images together. Both `bun test` and `bun run build` fail if a published local post lacks a published English version. The build reads existing files and runs independently of Codex.

## Checks

```sh
bun run lint
bun run typecheck
bun test
bun run build
```

Use `bun run format` to apply Biome fixes. The build writes the static site to `_site/`.

After adding a workflow or changing `uses:`, run [`gh actions-lock`](https://github.com/github/gh-actions-lock) and commit `.github/workflows/actions.lock` with the workflow.
