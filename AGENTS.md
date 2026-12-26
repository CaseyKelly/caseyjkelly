# AGENTS.md

Casey Kelly-Ajbani's personal site: React Router 7 in framework mode, Tailwind CSS 4, deployed to Vercel. See `README.md` for setup; this file covers what an agent needs on top of it.

## Before you push

Run what CI runs, in this order, and push only when all pass:

```sh
npm run format:check   # Prettier; fix with `npm run format`
npm run typecheck
npm test
npm run build
npm run test:e2e       # runs against build/, so build first
```

Node 26 (`engines` in `package.json`). Install with `npm ci`; never hand-edit `package-lock.json`, regenerate it with `npm install`.

For e2e in a sandbox with a preinstalled Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its path instead of running `npx playwright install`.

## Things that aren't obvious

- **There is no server.** `ssr: false` and every route is prerendered to static HTML (`react-router.config.ts`). Don't add `loader`/`action` code that needs a request at runtime, server-only modules, or API routes; they won't run on Vercel.
- **Adding a page is one route:** add it to `app/routes.ts` and give it a `meta` export that spreads `seo()` from `app/lib/seo.ts` with the page's own `path`; route meta replaces the root's, it doesn't merge. `prerender` and `sitemap.xml` are derived from `routes.ts` at build time (`react-router.config.ts`), and every page is in the sitemap unless its meta says `noindex`.
- **The not-found page** (the `*` route) is prerendered at `/404` and moved to `build/client/404.html` by `buildEnd`, which is what Vercel serves for unknown paths. `getStaticPaths()` skips `*`, so `/404` is added to `prerender` by name; keep it there.
- **Posts are Markdown in `posts/`**, read at build time by `app/lib/posts.server.ts`. Their routes, `rss.xml` and their `lastmod` dates in `sitemap.xml` all come from those files, so never list a post by hand. README's "Publishing a post" has the frontmatter.
- **Each post is its own static route**, registered by `app/routes.ts` from the files in `posts/`. Don't replace them with `writing/:slug`: the build fails while there are no posts to prerender, and an unknown slug would hydrate `404.html` as a post page and log an error.
- **The root loader** returns `hasPosts`, which hides the Writing nav links until the first post. Components read it with `useHasPosts()`; in tests pass `rootData` to `renderWithRouter()`. `e2e/writing.spec.ts` reads `posts/` too and runs the empty-state or the per-post checks to match.
- **E2E tests fail on any page error, console error, or failed asset request** (`e2e/fixtures.ts`). Import `test` from `./fixtures`, not `@playwright/test`. If a change logs to `console.error`, the e2e suite will catch it.
- **Unit tests** live next to their code as `*.test.tsx`. Components that render a `<Link>` need `renderWithRouter()` from `app/test-utils.tsx`.
- **Claude reviews each PR once**, when it's opened or marked ready (`.github/workflows/claude-code-review.yml`), and posts a `## Claude code review` comment. Add the `claude-review` label to re-review after more pushes; the job removes it again. Bot and fork PRs are skipped, and so is a PR that edits the workflow (the action only runs the version on `main`). It authenticates with the `CLAUDE_CODE_OAUTH_TOKEN` repo secret (from `claude setup-token`, valid about a year); without it the job fails. The `mattpocock/skills` plugin is pinned to a commit in that file; bump it deliberately.

## Conventions

- Match the surrounding code: function components, Tailwind utility classes, `lucide-react` for icons, `motion` (import from `motion/react`) for animation.
- Static assets go in `public/`. Project images ship as `.webp` with a `-640` variant for small screens.
- Dependency updates come from Renovate (`renovate.json`); don't bump versions by hand unless that's the task.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `CaseyKelly/caseyjkelly`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels, unrenamed: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root, created only when needed. See `docs/agents/domain.md`.
