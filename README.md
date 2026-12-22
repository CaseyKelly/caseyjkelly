<div align="center">

<a href="https://caseyjkelly.com">
  <img src=".github/assets/banner.svg" alt="casey kelly-ajbani: senior software engineer in Denver" width="100%" />
</a>

<p>
  <a href="https://caseyjkelly.com"><b>caseyjkelly.com</b></a> ·
  <a href="https://caseyjkelly.com/projects">Projects</a> ·
  <a href="https://caseyjkelly.com/CaseyKellyAjbaniResume.pdf">Resume</a> ·
  <a href="https://www.linkedin.com/in/caseyjkelly">LinkedIn</a> ·
  <a href="https://caseyjkelly.com/contact">Contact</a>
</p>

<p>
  <a href="https://github.com/CaseyKelly/caseyjkelly/actions/workflows/ci.yml"><img src="https://github.com/CaseyKelly/caseyjkelly/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/React_Router-8-CA4245?logo=reactrouter&logoColor=white" alt="React Router 8" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/GSAP-animated-0AE448?logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Vercel-static-000000?logo=vercel&logoColor=white" alt="Deployed on Vercel" />
  <img src="https://img.shields.io/badge/Renovate-enabled-1A1F6C?logo=renovatebot&logoColor=white" alt="Renovate" />
</p>

My personal website: a starfield you can play with, a name that leans toward your cursor, and a terminal that never stops typing. Built with [React Router](https://reactrouter.com/) (formerly Remix) and [Tailwind CSS](https://tailwindcss.com/), and every page is prerendered to static HTML at build time.

</div>

<br/>

<table>
  <tr>
    <td width="75%"><img src=".github/assets/home.webp" alt="Home page on desktop: the name in large letters on a night sky, above the Front Range and downtown Denver at dusk" /></td>
    <td width="25%"><img src=".github/assets/mobile.webp" alt="The same page on a phone" /></td>
  </tr>
</table>

## ✨ What's in it

|                           |                                                                                                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🌌 **Living background**  | Drifting nebula glows behind an interactive constellation that reacts to your cursor.                                                                             |
| 🏔️ **Denver at dusk**     | A light traces the Front Range, and the peaks, the sunset and downtown fill in behind it.                                                                         |
| 🔤 **Kinetic type**       | Stardust spells the name and the letters fade in over it. Then the name tilts toward the pointer and lifts the letters closest to it ([GSAP](https://gsap.com/)). |
| ⌨️ **Terminal tagline**   | `~/denver $ building …` scrambles through what I build, from design systems to cloud infrastructure.                                                              |
| 🧲 **Magnetic nav**       | Links follow the cursor a little before you click them.                                                                                                           |
| ♿ **Motion-aware**       | Every animation respects `prefers-reduced-motion`.                                                                                                                |
| ⚡ **No server**          | `ssr: false` and every route prerendered, so Vercel serves plain files from the edge.                                                                             |
| 🧪 **Tested like an app** | Vitest unit tests plus Playwright e2e on desktop and mobile Chrome, which fail on any console error or broken asset.                                              |

## 🗺️ How it ships

```mermaid
flowchart LR
  A["app/routes.ts<br/>posts/*.md"] -->|react-router build| B["Prerender<br/>every route and post + /404"]
  B --> C["build/client<br/>static HTML + assets"]
  C -->|buildEnd| D["404.html<br/>rss.xml, sitemap.xml"]
  C --> E(("Vercel"))
  D --> E
  PR["Pull request<br/>(incl. Renovate)"] --> CI{"CI"}
  CI -->|format · typecheck · unit| OK1["✅"]
  CI -->|build → Playwright e2e| OK2["✅"]
```

## 🚀 Running locally

```sh-session
git clone https://github.com/caseykelly/caseyjkelly.git
cd caseyjkelly
npm install
npm run dev
```

`npm run build` writes the static site to `build/client`, which Vercel serves as-is (see `vercel.json`). There is no server: every route is prerendered, and unknown paths get `404.html`.

## 🧪 Testing

CI (`.github/workflows/ci.yml`) runs on every pull request, including Renovate's:

```sh-session
npm run format:check   # Prettier
npm run typecheck      # React Router route types + tsc
npm test               # Vitest unit tests (npm run test:coverage for a coverage report)
npm run build          # static production build
npm run test:e2e       # Playwright against that build, desktop + mobile Chrome
```

Unit tests sit next to the code they test as `*.test.tsx`; components that render a `<Link>` use `renderWithRouter()` from `app/test-utils.tsx`. End-to-end specs live in `e2e/` and run against `build/client` served by [`serve`](https://github.com/vercel/serve), which handles clean URLs and `404.html` the way Vercel does. Every e2e test also fails on uncaught page errors, console errors, or assets that fail to load. Run `npx playwright install chromium` once before the first local e2e run.

## ➕ Adding a page

Add a route in `app/routes.ts` whose `meta` spreads `seo()` from `app/lib/seo.ts` with the page's path. The build prerenders it and lists it in `sitemap.xml`, and the e2e suite checks every page in that sitemap.

## ✍️ Publishing a post

Add a Markdown file to `posts/`. Its name is its URL: `posts/my-first-post.md` is published at `/writing/my-first-post`, so use lowercase letters, digits and hyphens.

```md
---
title: What I learned shipping X
description: One or two sentences for search results, link previews and the feed.
date: 2026-12-10
updated: 2026-12-12 # optional: the date of a meaningful revision
---

The post, in Markdown. Start headings at `##`, since the title is the page's `h1`.
```

The build does the rest: it prerenders the post, lists it newest first at `/writing`, adds it to `rss.xml` and to `sitemap.xml` with its date, and gives it `BlogPosting` structured data. A post with a bad file name or missing frontmatter fails the build with a message naming the file.

Until the first post exists, `/writing` shows an empty state marked `noindex`, stays out of the sitemap, and no nav links to it. The first post turns all of that on.

With `npm run dev` running, restart it after adding a post: each post's route is registered when the server starts (see `app/routes.ts`).

## 🎸 Also by me

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://www.fantasyphish.com"><img src="public/projects/fantasyphish-640.webp" alt="FantasyPhish" /></a>
      <h3><a href="https://github.com/CaseyKelly/fantasyphish">FantasyPhish</a></h3>
      Fantasy sports for Phish fans: pick 13 songs, score live as the band plays them, climb the tour leaderboard.
    </td>
    <td width="50%" valign="top">
      <a href="https://www.kelsokellymusic.com"><img src="public/projects/kelso-kelly-640.webp" alt="Kelso Kelly Music" /></a>
      <h3><a href="https://github.com/CaseyKelly/kelso-kelly-site">Kelso Kelly Music</a></h3>
      A musician's website that runs itself, with Google Calendar and Drive as the CMS.
    </td>
  </tr>
</table>

<div align="center">
<sub>Made in Denver, CO 🏔️</sub>
</div>
