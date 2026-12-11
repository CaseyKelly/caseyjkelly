import { WRITING_PATH, lastModified, postPath, type PostMeta } from "./posts";
import { SITE_URL } from "./seo";

// The machine-readable lists of posts that buildEnd in react-router.config.ts
// writes into build/client: the RSS feed, and the writing pages' entries in
// sitemap.xml.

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

export interface SitemapEntry {
  /** Absolute URL */
  loc: string;
  /** YYYY-MM-DD */
  lastmod?: string;
}

/**
 * Sitemap entries for /writing and every post. None while there are no
 * posts: the empty index is kept out of search results until it has some.
 */
export function writingSitemapEntries(posts: PostMeta[]): SitemapEntry[] {
  if (posts.length === 0) return [];
  return [
    {
      loc: SITE_URL + WRITING_PATH,
      lastmod: newest(posts.map(lastModified)),
    },
    ...posts.map((post) => ({
      loc: SITE_URL + postPath(post.slug),
      lastmod: lastModified(post),
    })),
  ];
}

/** Adds `entries` to the end of a sitemap.xml document. */
export function addToSitemap(xml: string, entries: SitemapEntry[]): string {
  const end = xml.lastIndexOf("</urlset>");
  if (end === -1) throw new Error("sitemap.xml has no closing </urlset>");
  const urls = entries.map(
    ({ loc, lastmod }) =>
      `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>\n`,
  );
  return xml.slice(0, end) + urls.join("") + xml.slice(end);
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
