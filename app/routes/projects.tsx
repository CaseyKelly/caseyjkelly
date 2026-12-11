import { Link } from "react-router";
import { Navigation } from "../components/nav";
import {
  describeProjects,
  ProjectList,
  type Project,
} from "../components/project-list";
import Sky from "../components/sky";
import { seo } from "../lib/seo";

export const meta = () =>
  seo({
    title: "Projects | Casey Kelly-Ajbani",
    path: "/projects",
    description: `Projects by Casey Kelly-Ajbani: ${describeProjects(projects)}.`,
  });

const projects: Project[] = [
  {
    name: "FantasyPhish",
    pitch: "Fantasy sports for Phish fans",
    summary: "FantasyPhish, a fantasy game for Phish tours",
    description:
      "Pick 13 songs before each show, score points live as the band plays them, and climb the tour leaderboard. Scores update every 10 minutes during a show from phish.net setlists, picks lock at 7 PM in each venue's time zone, and it installs on your phone as a PWA.",
    // from the production database as of Oct 2026; round down so they stay
    // true as it grows
    stats: [
      { value: "200+", label: "players" },
      { value: "600+", label: "entries" },
      { value: "8,000+", label: "song picks" },
      { value: "46", label: "shows" },
    ],
    screenshot: {
      file: "fantasyphish",
      alt: "FantasyPhish landing page with the song picker",
    },
    stack: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "Neon Postgres",
      "NextAuth",
      "PWA",
      "Playwright",
      "Vitest",
    ],
    live: {
      href: "https://www.fantasyphish.com",
      label: "Play at fantasyphish.com",
    },
    source: "https://github.com/CaseyKelly/fantasyphish",
  },
  {
    name: "Curbcut",
    pitch: "Accessibility fixes in a pull request you approve",
    summary: "Curbcut, an AI agent that fixes accessibility bugs",
    status: "Currently building",
    description: (
      <>
        An AI agent that finds accessibility bugs and fixes them. Point it at a
        URL and it scans the page against WCAG 2.1 AA, explains each issue in
        plain language, finds the React component in your repo that causes it,
        and drafts a minimal fix. Nothing changes until a person approves the
        diff; then it opens a pull request and re-scans the preview deploy.
        Prompt changes have to beat an eval suite, not just a demo. I'm building
        it now with my wife,{" "}
        <Link to="https://github.com/UpasanaAjbani" target="_blank">
          @UpasanaAjbani
        </Link>
        .
      </>
    ),
    screenshot: {
      file: "curbcut",
      alt: "Curbcut banner over a concept mockup of a scan in the terminal",
    },
    stack: [
      "Next.js",
      "TypeScript",
      "Claude API",
      "axe-core",
      "Playwright",
      "Drizzle",
      "Postgres",
      "Zod",
      "Vitest",
    ],
    source: "https://github.com/CaseyKelly/Curbcut",
  },
  {
    name: "Kelso Kelly Music",
    pitch: "A musician's website that runs itself",
    summary:
      "Kelso Kelly Music, a musician's site that syncs from Google Calendar and Drive",
    description:
      "A production site for a Northern Colorado musician that uses Google Workspace as the CMS. He adds a gig to Google Calendar or drops photos and videos into Drive, and push-notification webhooks sync it to the site within seconds: photos are converted to WebP and served from a CDN, and raw videos are uploaded to YouTube by a GitHub Actions job.",
    screenshot: { file: "kelso-kelly", alt: "Kelso Kelly Music homepage" },
    stack: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Neon Postgres",
      "Google APIs",
      "Vercel Blob",
      "GitHub Actions",
      "Vitest",
      "Playwright",
    ],
    live: {
      href: "https://www.kelsokellymusic.com",
      label: "Visit kelsokellymusic.com",
    },
    source: "https://github.com/CaseyKelly/kelso-kelly-site",
  },
  {
    name: "caseyjkelly.com",
    pitch: "The site you're on",
    summary: "this site",
    description:
      "My personal site: an interactive starfield behind a name that leans toward your cursor, and a terminal tagline that keeps typing. Every animation respects reduced-motion settings. There's no server: every page is prerendered to static HTML at build time, and Playwright tests on desktop and mobile Chrome fail on any console error or broken asset.",
    screenshot: {
      file: "caseyjkelly",
      alt: "caseyjkelly.com home page: the name over a constellation",
    },
    stack: [
      "React Router",
      "TypeScript",
      "Tailwind CSS",
      "GSAP",
      "Motion",
      "Vitest",
      "Playwright",
      "Vercel",
    ],
    source: "https://github.com/CaseyKelly/caseyjkelly",
  },
];

export default function Projects() {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-linear-to-tl from-black via-zinc-600/20 to-black">
      <Sky className="opacity-70" />
      <Navigation />
      <div className="container flex flex-col items-center justify-center min-h-dvh px-4 py-20 mx-auto">
        <h1 className="mb-10 text-3xl text-center text-white opacity-0 font-display sm:text-4xl md:mb-14 animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100">
          Projects
        </h1>
        <ProjectList projects={projects} />
      </div>
    </main>
  );
}
