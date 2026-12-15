import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";

// Every indexed page, read from the sitemap the build generated rather than
// kept here, so a page added to app/routes.ts gets these checks too
const sitemap = readFileSync(
  new URL("../build/client/sitemap.xml", import.meta.url),
  "utf8",
);
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => ({
  url,
  path: new URL(url).pathname,
}));

const vercelConfig: { redirects: { source: string; destination: string }[] } =
  JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));

test.describe("whole site", () => {
  for (const { path } of pages) {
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
  }

  test("publishes SEO and social metadata", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /^Casey Kelly-Ajbani is a senior software engineer in Denver, CO/,
    );
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      "content",
      "Casey Kelly-Ajbani",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "Casey Kelly-Ajbani | Senior Software Engineer in Denver",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://www.caseyjkelly.com/og-image.png",
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /index, follow/,
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  for (const { path, url } of pages) {
    // a page missing from the prerender gets 404.html (or, for /projects, a
    // listing of public/projects/), which still looks right once it hydrates
    test(`${path} is served as its own page with one canonical URL`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      await expect(canonical).toHaveAttribute("href", url);
    });
  }

  test("serves a sitemap that lists the home page", async ({ request }) => {
    const response = await request.get("/sitemap.xml");

    expect(response.status()).toBe(200);
    expect(await response.text()).toBe(sitemap);
    expect(pages.map((p) => p.path)).toContain("/");
  });

  test("links only to pages in the sitemap", async ({ page, baseURL }) => {
    const listed = pages.map((p) => p.path);

    for (const { path } of pages) {
      await page.goto(path);
      const hrefs = await page
        .locator("a[href]")
        .evaluateAll((links) =>
          links.map((a) => (a as HTMLAnchorElement).href),
        );

      for (const href of hrefs) {
        const { origin, pathname } = new URL(href);
        if (origin !== new URL(baseURL!).origin) continue; // another site
        if (/\.\w+$/.test(pathname)) continue; // a file, such as the résumé
        expect(listed, `${path} links to ${pathname}`).toContain(pathname);
      }
    }
  });

  test("points crawlers at the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");

    expect(response.status()).toBe(200);
    expect(await response.text()).toContain(
      "Sitemap: https://www.caseyjkelly.com/sitemap.xml",
    );
  });

  test("serves the favicon", async ({ request }) => {
    const response = await request.get("/favicon.png");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });

  test("serves the social preview image", async ({ request }) => {
    const response = await request.get("/og-image.png");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });

  test("describes the site and Casey as linked data", async ({ page }) => {
    await page.goto("/");

    const json = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    const graph: Record<string, unknown>[] = JSON.parse(json ?? "")["@graph"];
    const byType = (type: string) => graph.find((n) => n["@type"] === type);

    // Google takes the site name shown in results from the WebSite node
    expect(byType("WebSite")).toMatchObject({
      name: "Casey Kelly-Ajbani",
      url: "https://www.caseyjkelly.com/",
    });
    expect(byType("Person")).toMatchObject({
      name: "Casey Kelly-Ajbani",
      alternateName: "Casey Kelly",
      url: "https://www.caseyjkelly.com/",
      sameAs: [
        "https://github.com/CaseyKelly",
        "https://www.linkedin.com/in/caseyjkelly",
        "https://x.com/Caseyk819",
      ],
    });
    expect(byType("ProfilePage")).toMatchObject({
      mainEntity: { "@id": byType("Person")?.["@id"] },
    });
  });

  test("redirects only to files the site serves", async ({ request }) => {
    // serve doesn't apply vercel.json redirects, so request each destination
    for (const { destination } of vercelConfig.redirects) {
      const response = await request.get(destination);
      expect(response.status(), destination).toBe(200);
    }
  });

  test("returns a 404 for unknown pages", async ({ page }) => {
    const response = await page.goto("/does-not-exist/at/all");

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Page not found | Casey Kelly-Ajbani");
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );

    // the page hydrates at any URL, so its links work client-side
    await page.getByRole("link", { name: "Back to home" }).last().click();
    await expect(page).toHaveURL("/");
    await expect(page).toHaveTitle(
      "Casey Kelly-Ajbani | Senior Software Engineer in Denver",
    );
  });
});
