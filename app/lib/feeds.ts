import { WRITING_PATH, lastModified, postPath, type PostMeta } from "./posts";
import { SITE_URL } from "./seo";

// What buildEnd in react-router.config.ts needs to tell machines about posts:
// the RSS feed, and the dates of the writing pages in sitemap.xml.

export const RSS_PATH = "/rss.xml";
export const FEED_TITLE = "Casey Kelly-Ajbani";
const FEED_DESCRIPTION =
  "Writing by Casey Kelly-Ajbani, a senior software engineer in Denver, CO.";

/** An RSS 2.0 feed of `posts`, in the order given (newest first). */
export function rss(posts: PostMeta[]): string {
  const items = posts.map((post) => {
    const url = SITE_URL + postPath(post.slug);
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${rfc822(post.date)}</pubDate>`,
      `      <description>${escapeXml(post.description)}</description>`,
      "    </item>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(FEED_TITLE)}</title>`,
    `    <link>${SITE_URL}${WRITING_PATH}</link>`,
    `    <description>${escapeXml(FEED_DESCRIPTION)}</description>`,
    "    <language>en-us</language>",
    `    <atom:link href="${SITE_URL}${RSS_PATH}" rel="self" type="application/rss+xml"/>`,
    // the newest change rather than the build time, so rebuilding the site
    // without touching a post doesn't look like news to feed readers
    ...(posts.length > 0
      ? [
          `    <lastBuildDate>${rfc822(newest(posts.map(lastModified)))}</lastBuildDate>`,
        ]
      : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

/**
 * When /writing and each post last changed, by path, for sitemap.xml. The
 * index changes whenever any post does.
 */
export function writingLastmod(posts: PostMeta[]): Record<string, string> {
  if (posts.length === 0) return {};
  return {
    [WRITING_PATH]: newest(posts.map(lastModified)),
    ...Object.fromEntries(
      posts.map((post) => [postPath(post.slug), lastModified(post)]),
    ),
  };
}

function newest(dates: string[]): string {
  return dates.reduce((a, b) => (b > a ? b : a));
}

// RSS dates are RFC 822; a post's date is a day, so it's midnight UTC
function rfc822(date: string): string {
  return new Date(`${date}T00:00:00Z`).toUTCString();
}

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
