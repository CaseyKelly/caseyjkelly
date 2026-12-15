import { describe, expect, it } from "vitest";
import { rss, writingLastmod } from "./feeds";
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

describe("writingLastmod", () => {
  it("has no dates while there are no posts", () => {
    expect(writingLastmod([])).toEqual({});
  });

  it("dates each post by its last change, and the index by the newest", () => {
    expect(writingLastmod([newer, older])).toEqual({
      "/writing": "2026-12-05",
      "/writing/newer-post": "2026-12-05",
      "/writing/older-post": "2026-11-02",
    });
  });
});
