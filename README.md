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

Set `published: true` and run `bun run build` locally. For missing English files only, the build uses [Codex CLI](https://developers.openai.com/codex/cli/) and the repository's [`$translate-article`](.agents/skills/translate-article/SKILL.md) skill. Sign in with `codex login` before the first translation.

- Local posts: `articles/en/<slug>.md`
- Published Zenn posts discovered via RSS: `articles/en/zenn/<slug>.md` and `images/zenn/<slug>/`

Review the output with `bun run dev` and commit the generated files. To regenerate a translation, remove its English file and rebuild. Dev, tests, CI, and Vercel never run Codex. `bun test` checks that published local posts have both Japanese and English versions.

## Checks

```sh
bun run lint
bun run typecheck
bun test
bun run build
```

Use `bun run format` to apply Biome fixes. The build writes the static site to `_site/`.

After adding a workflow or changing `uses:`, run [`gh actions-lock`](https://github.com/github/gh-actions-lock) and commit `.github/workflows/actions.lock` with the workflow.
