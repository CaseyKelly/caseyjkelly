import { describe, expect, it } from "vitest";
import {
  DEFAULT_DESCRIPTION,
  PERSON_ID,
  SITE_URL,
  personJsonLd,
  seo,
} from "./seo";

describe("seo", () => {
  it("builds the canonical and Open Graph URL from the page path", () => {
    const tags = seo({ title: "Projects", path: "/projects" });

    expect(tags).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: `${SITE_URL}/projects`,
    });
    expect(tags).toContainEqual({
      property: "og:url",
      content: `${SITE_URL}/projects`,
    });
  });

  it("uses the www origin that caseyjkelly.com redirects to", () => {
    expect(SITE_URL).toBe("https://www.caseyjkelly.com");
  });

  it("falls back to the site description", () => {
    const tags = seo({ title: "Casey Kelly-Ajbani", path: "/" });

    expect(tags).toContainEqual({
      name: "description",
      content: expect.stringMatching(
        /^Casey Kelly-Ajbani is a senior software engineer in Denver/,
      ),
    });
  });

  it("keeps the default description short enough to show in full", () => {
    expect(DEFAULT_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  it("names the site after Casey rather than the domain", () => {
    expect(seo({ title: "x", path: "/" })).toContainEqual({
      property: "og:site_name",
      content: "Casey Kelly-Ajbani",
    });
  });

  it("uses one title and description for the page and its social cards", () => {
    const tags = seo({
      title: "Contact",
      path: "/contact",
      description: "Say hi.",
    });

    expect(tags).toContainEqual({ title: "Contact" });
    expect(tags).toContainEqual({ property: "og:title", content: "Contact" });
    expect(tags).toContainEqual({ name: "description", content: "Say hi." });
    expect(tags).toContainEqual({
      property: "og:description",
      content: "Say hi.",
    });
  });

  it("shares a large preview image with its dimensions", () => {
    const tags = seo({ title: "x", path: "/" });

    expect(tags).toContainEqual({
      property: "og:image",
      content: `${SITE_URL}/og-image.png`,
    });
    expect(tags).toContainEqual({
      property: "og:image:width",
      content: "1200",
    });
    expect(tags).toContainEqual({
      property: "og:image:height",
      content: "630",
    });
    expect(tags).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });
  });

  it("lets search engines index the page", () => {
    expect(seo({ title: "x", path: "/" })).toContainEqual({
      name: "robots",
      content: "index, follow, max-image-preview:large",
    });
  });

  it("credits Casey's X account on social cards", () => {
    expect(seo({ title: "x", path: "/" })).toContainEqual({
      name: "twitter:site",
      content: "@Caseyk819",
    });
  });

  it("can keep a page out of search results", () => {
    const robots = seo({ title: "x", path: "/", noindex: true }).filter(
      (tag) => "name" in tag && tag.name === "robots",
    );

    expect(robots).toEqual([{ name: "robots", content: "noindex" }]);
  });

  it("shares a page as a website unless it's an article", () => {
    const ogType = (tags: ReturnType<typeof seo>) =>
      tags.filter((tag) => "property" in tag && tag.property === "og:type");

    expect(ogType(seo({ title: "x", path: "/" }))).toEqual([
      { property: "og:type", content: "website" },
    ]);
    expect(ogType(seo({ title: "x", path: "/", type: "article" }))).toEqual([
      { property: "og:type", content: "article" },
    ]);
  });

  it("identifies Casey by the home page's Person @id", () => {
    expect(PERSON_ID).toBe("https://www.caseyjkelly.com/#person");
  });
});

describe("personJsonLd", () => {
  it("describes Casey and every account elsewhere", () => {
    expect(personJsonLd).toMatchObject({
      "@type": "Person",
      "@id": "https://www.caseyjkelly.com/#person",
      name: "Casey Kelly-Ajbani",
      alternateName: "Casey Kelly",
      url: "https://www.caseyjkelly.com/",
      jobTitle: "Senior Software Engineer",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Denver",
        addressRegion: "CO",
        addressCountry: "US",
      },
      sameAs: [
        "https://github.com/CaseyKelly",
        "https://www.linkedin.com/in/caseyjkelly",
        "https://x.com/Caseyk819",
      ],
    });
  });
});
