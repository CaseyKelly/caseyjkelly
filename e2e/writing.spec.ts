import type { Page } from "@playwright/test";
import { WRITING_PATH, formatPostDate, postPath } from "../app/lib/posts";
import { getPosts } from "../app/lib/posts.server";
import { expect, test } from "./fixtures";

// The posts the build prerendered, read from posts/ the same way. Which
// checks run follows what's there: the empty-state checks until the first
// post is published, then the checks for every post.
const posts = getPosts();
const SITE = "https://www.caseyjkelly.com";
// site.spec.ts runs these page checks on everything in the sitemap, which
// covers the writing pages once there's a post. Until then /writing is noindex
// and so not in the sitemap, and is checked here instead.
const pages = posts.length > 0 ? [] : [WRITING_PATH];

/** The browser XML parser's error for `xml`, or null if it's well-formed. */
async function parseError(page: Page, xml: string): Promise<string | null> {
  return page.evaluate(
    (text) =>
      new DOMParser()
        .parseFromString(text, "application/xml")
        .querySelector("parsererror")?.textContent ?? null,
    xml,
  );
}

test.describe("writing", () => {
  for (const path of pages) {
    test(`${path} fits the viewport without sideways scrolling`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test(`${path} can be navigated by keyboard`, async ({ page }) => {
      await page.goto(path);

      await page.keyboard.press("Tab");
      const focused = page.locator(":focus");
      await expect(focused).toHaveCount(1);
      expect(await focused.evaluate((el) => el.tagName)).toBe("A");
    });

    test(`${path} has exactly one canonical URL`, async ({ page }) => {
      await page.goto(path);

      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      await expect(canonical).toHaveAttribute("href", SITE + path);
    });
  }

  for (const path of ["/", "/projects", WRITING_PATH]) {
    test(`${path} points feed readers at the RSS feed`, async ({ page }) => {
      await page.goto(path);

      await expect(
        page.locator('link[rel="alternate"][type="application/rss+xml"]'),
      ).toHaveAttribute("href", "/rss.xml");
    });
  }

  test("serves an RSS feed of every post, newest first", async ({ page }) => {
    const response = await page.request.get("/rss.xml");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");
    const xml = await response.text();
    expect(await parseError(page, xml)).toBeNull();
    expect(xml).toContain(`<link>${SITE}${WRITING_PATH}</link>`);
    const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map(
      ([, link]) => link,
    );
    expect(links).toEqual(posts.map((post) => SITE + postPath(post.slug)));
  });

  test("keeps the sitemap well-formed", async ({ page }) => {
    const xml = await (await page.request.get("/sitemap.xml")).text();

    expect(await parseError(page, xml)).toBeNull();
  });

  test("returns a 404 for a post that doesn't exist", async ({ page }) => {
    const response = await page.goto(`${WRITING_PATH}/no-such-post`);

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
  });

  test.describe("before the first post", () => {
    test.skip(posts.length > 0, "only while posts/ is empty");

    test("says so, and stays out of search results", async ({ page }) => {
      await page.goto(WRITING_PATH);

      await expect(
        page.getByRole("heading", { level: 1, name: "Writing" }),
      ).toBeVisible();
      await expect(page.getByText(/^No posts yet\./)).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex",
      );
    });

    test("is left out of the sitemap", async ({ request }) => {
      const xml = await (await request.get("/sitemap.xml")).text();

      expect(xml).not.toContain(`${SITE}${WRITING_PATH}`);
    });

    for (const path of ["/", "/projects"]) {
      test(`isn't linked from ${path}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeAttached();

        await expect(page.getByRole("link", { name: "Writing" })).toHaveCount(
          0,
        );
      });
    }
  });

  test.describe("with posts", () => {
    test.skip(posts.length === 0, "needs a post in posts/");

    test("lists every post, newest first, for search engines to index", async ({
      page,
    }) => {
      await page.goto(WRITING_PATH);

      await expect(page.getByRole("article").getByRole("heading")).toHaveText(
        posts.map((post) => post.title),
      );
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /^index, follow/,
      );
    });

    test("lists the writing pages in the sitemap with when they changed", async ({
      request,
    }) => {
      const xml = await (await request.get("/sitemap.xml")).text();

      expect(xml).toContain(`<loc>${SITE}${WRITING_PATH}</loc><lastmod>`);
      for (const post of posts) {
        expect(xml).toContain(
          `<loc>${SITE}${postPath(post.slug)}</loc><lastmod>${post.updated ?? post.date}</lastmod>`,
        );
      }
    });

    test("is linked from the home page and opens a post without reloading", async ({
      page,
    }) => {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Writing" })
        .click();
      await expect(page).toHaveURL(WRITING_PATH);
      await expect(
        page.getByRole("heading", { level: 1, name: "Writing" }),
      ).toBeVisible();

      // client-side navigation fetches the post's prerendered .data file
      const [newest] = posts;
      await page.getByRole("link", { name: newest.title }).click();
      await expect(page).toHaveURL(postPath(newest.slug));
      await expect(
        page.getByRole("heading", { level: 1, name: newest.title }),
      ).toBeVisible();
      await expect(page).toHaveTitle(`${newest.title} | Casey Kelly-Ajbani`);
    });

    for (const post of posts) {
      test(`${postPath(post.slug)} is published as an article by Casey`, async ({
        page,
      }) => {
        await page.goto(postPath(post.slug));

        await expect(page).toHaveTitle(`${post.title} | Casey Kelly-Ajbani`);
        await expect(
          page.getByRole("heading", { level: 1, name: post.title }),
        ).toBeVisible();
        await expect(page.getByText(formatPostDate(post.date))).toBeVisible();
        await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
          "content",
          "article",
        );

        const json = await page
          .locator('script[type="application/ld+json"]')
          .textContent();
        expect(JSON.parse(json ?? "")).toMatchObject({
          "@type": "BlogPosting",
          headline: post.title,
          datePublished: post.date,
          dateModified: post.updated ?? post.date,
          author: { "@id": `${SITE}/#person` },
        });
      });
    }
  });
});
