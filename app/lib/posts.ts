// What pages and feeds need to know about a post. Loading posts from
// posts/*.md happens at build time in posts.server.ts; this module is safe to
// import from components.

/** A post's frontmatter, plus the slug its file name gives it. */
export interface PostMeta {
  /** From the file name: posts/<slug>.md is published at /writing/<slug> */
  slug: string;
  title: string;
  /** One or two sentences for search results, link previews and the feed */
  description: string;
  /** Publication date, YYYY-MM-DD */
  date: string;
  /** Date of the last meaningful revision, YYYY-MM-DD */
  updated?: string;
}

export interface Post extends PostMeta {
  /** The Markdown body, rendered to HTML at build time */
  html: string;
}

export const WRITING_PATH = "/writing";

export function postPath(slug: string): string {
  return `${WRITING_PATH}/${slug}`;
}

/** When the post last changed: its updated date, or else its publication date. */
export function lastModified(post: PostMeta): string {
  return post.updated ?? post.date;
}

// Dates are calendar days with no time zone. Formatting them in UTC keeps the
// prerendered HTML and the hydrated page on the same day wherever the reader is.
const longDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "2026-12-10" -> "December 10, 2026" */
export function formatPostDate(date: string): string {
  return longDate.format(new Date(`${date}T00:00:00Z`));
}
