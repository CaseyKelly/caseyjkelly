import { describe, expect, it } from "vitest";
import { addToSitemap, rss, writingSitemapEntries } from "./feeds";
import type { PostMeta } from "./posts";

const newer: PostMeta = {
  slug: "newer-post",
  title: "Tests & types <in> practice",
  description: "Why I write the test first.",
  date: "2026-12-01",
  updated: "2026-12-05",
};
const older: PostMeta = {
  slug: "older-post",
  title: "An older post",
  description: "From before.",
  date: "2026-11-02",
};

const items = (xml: string) =>
  [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => item);

describe("rss", () => {
  it("describes the site's writing as an RSS 2.0 channel", () => {
    const xml = rss([newer, older]);

    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss /);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain("<title>Casey Kelly-Ajbani</title>");
    expect(xml).toContain("<link>https://www.caseyjkelly.com/writing</link>");
    expect(xml).toContain(
      '<atom:link href="https://www.caseyjkelly.com/rss.xml" rel="self" type="application/rss+xml"/>',
    );
  });

  it("lists each post in the order given, linking to its page", () => {
    const [first, second] = items(rss([newer, older]));

    expect(first).toContain(
      "<link>https://www.caseyjkelly.com/writing/newer-post</link>",
    );
    expect(first).toContain(
      '<guid isPermaLink="true">https://www.caseyjkelly.com/writing/newer-post</guid>',
    );
    expect(first).toContain(
      "<description>Why I write the test first.</description>",
    );
    expect(second).toContain("<title>An older post</title>");
  });

  it("dates each post by when it was published, in RFC 822", () => {
    const [first] = items(rss([newer]));

    expect(first).toContain("<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>");
  });

  it("escapes text so a title can't break the XML", () => {
    expect(rss([newer])).toContain(
      "<title>Tests &amp; types &lt;in&gt; practice</title>",
    );
  });

  it("dates the feed by its newest change, not the build", () => {
    expect(rss([newer, older])).toContain(
      "<lastBuildDate>Sat, 05 Dec 2026 00:00:00 GMT</lastBuildDate>",
    );
  });

  it("is a valid, empty channel before the first post", () => {
    const xml = rss([]);

    expect(items(xml)).toEqual([]);
    expect(xml).not.toContain("lastBuildDate");
    expect(xml).toContain("</channel>\n</rss>\n");
  });
});

describe("writingSitemapEntries", () => {
  it("lists nothing while there are no posts", () => {
    expect(writingSitemapEntries([])).toEqual([]);
  });

  it("lists the writing index and every post with when it last changed", () => {
    expect(writingSitemapEntries([newer, older])).toEqual([
      { loc: "https://www.caseyjkelly.com/writing", lastmod: "2026-12-05" },
      {
        loc: "https://www.caseyjkelly.com/writing/newer-post",
        lastmod: "2026-12-05",
      },
      {
        loc: "https://www.caseyjkelly.com/writing/older-post",
        lastmod: "2026-11-02",
      },
    ]);
  });
});

describe("addToSitemap", () => {
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    "  <url><loc>https://example.com/</loc></url>",
    "</urlset>",
    "",
  ].join("\n");

  it("adds entries after the existing ones", () => {
    expect(
      addToSitemap(sitemap, [
        { loc: "https://example.com/a", lastmod: "2026-12-01" },
        { loc: "https://example.com/b" },
      ]),
    ).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "  <url><loc>https://example.com/</loc></url>",
        "  <url><loc>https://example.com/a</loc><lastmod>2026-12-01</lastmod></url>",
        "  <url><loc>https://example.com/b</loc></url>",
        "</urlset>",
        "",
      ].join("\n"),
    );
  });

  it("leaves the sitemap as it was when there's nothing to add", () => {
    expect(addToSitemap(sitemap, [])).toBe(sitemap);
  });

  it("fails on a sitemap it can't add to", () => {
    expect(() => addToSitemap("<urlset>", [])).toThrow("</urlset>");
  });
});
