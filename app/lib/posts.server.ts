import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Marked } from "marked";
import { parse as parseYaml } from "yaml";
import type { Post, PostMeta } from "./posts";

// Build-time only: react-router.config.ts, app/routes.ts and the writing
// routes' loaders read posts from disk while the site is built (and by the
// dev server). The `.server` suffix keeps this module and its Markdown parser
// out of the browser bundle.

/**
 * posts/ at the repo root. Resolved against the working directory because
 * this runs from the config, from routes.ts and from the built server bundle
 * in build/server, all of which run from the repo root.
 */
export const POSTS_DIR = path.resolve("posts");

// file names become URLs
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

// Posts are written by Casey and committed to this repo, so their HTML is
// trusted and passed through as written
const markdown = new Marked({ gfm: true });

/** The slug of every post in `dir`, in no particular order. */
export function getPostSlugs(dir = POSTS_DIR): string[] {
  let files: string[];
  try {
    files = readdirSync(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return files
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const slug = file.slice(0, -".md".length);
      if (!SLUG.test(slug)) {
        throw new Error(
          `posts/${file}: the file name becomes the post's URL, so use only lowercase letters, digits and single hyphens, like my-first-post.md`,
        );
      }
      return slug;
    });
}

/**
 * Whether any post is published. The one place that decides whether the post
 * route (app/routes.ts) and the Writing nav links (the root loader) exist.
 */
export function hasPosts(dir = POSTS_DIR): boolean {
  return getPostSlugs(dir).length > 0;
}

/** Every post's metadata, newest first. Throws if any post is malformed. */
export function getPosts(dir = POSTS_DIR): PostMeta[] {
  return getPostSlugs(dir)
    .map((slug) => readPost(dir, slug).meta)
    .sort(newestFirst);
}

/** One post with its body rendered to HTML, or undefined if there's none. */
export function getPost(slug: string, dir = POSTS_DIR): Post | undefined {
  // only ever read a file that's listed, so a URL can't reach outside posts/
  if (!getPostSlugs(dir).includes(slug)) return undefined;
  const { meta, body } = readPost(dir, slug);
  return { ...meta, html: markdown.parse(body, { async: false }) };
}

function readPost(dir: string, slug: string) {
  return parsePost(slug, readFileSync(path.join(dir, `${slug}.md`), "utf8"));
}

/**
 * Splits a post's source into its frontmatter and Markdown body, and checks
 * the frontmatter has everything the pages and feed need.
 */
export function parsePost(
  slug: string,
  source: string,
): { meta: PostMeta; body: string } {
  const file = `posts/${slug}.md`;
  const match = FRONTMATTER.exec(source);
  if (!match) {
    throw new Error(
      `${file}: start the file with frontmatter between two --- lines (title, description, date)`,
    );
  }

  let data: unknown;
  try {
    data = parseYaml(match[1]);
  } catch (error) {
    throw new Error(
      `${file}: invalid frontmatter: ${(error as Error).message}`,
      { cause: error },
    );
  }
  const fields = (data ?? {}) as Record<string, unknown>;

  const text = (key: string): string => {
    const value = fields[key];
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${file}: frontmatter needs a ${key}`);
    }
    return value.trim();
  };
  const day = (key: string): string => {
    const value = text(key);
    if (!DATE.test(value) || !isRealDate(value)) {
      throw new Error(
        `${file}: ${key} must be a date like 2026-12-10, not "${value}"`,
      );
    }
    return value;
  };

  const meta: PostMeta = {
    slug,
    title: text("title"),
    description: text("description"),
    date: day("date"),
  };
  if (fields.updated !== undefined) {
    meta.updated = day("updated");
    if (meta.updated < meta.date) {
      throw new Error(`${file}: updated can't be before date`);
    }
  }

  return { meta, body: source.slice(match[0].length) };
}

// rejects dates like 2026-02-30 that match the pattern but don't exist
function isRealDate(date: string): boolean {
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)
  );
}

function newestFirst(a: PostMeta, b: PostMeta): number {
  return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
}
