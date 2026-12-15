import { expect, test } from "./fixtures";

test.describe("projects page", () => {
  test("has its own title", async ({ page }) => {
    await page.goto("/projects");

    await expect(page).toHaveTitle("Projects | Casey Kelly-Ajbani");
  });

  test("gives every project card working links", async ({ page }) => {
    await page.goto("/projects");

    const cards = await page.locator("article").all();
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      await expect(card.getByRole("heading", { level: 2 })).toBeVisible();
      await expect(card.getByRole("link", { name: "View source" })).toHaveCount(
        1,
      );

      // every link a person can reach, including any in the description;
      // the screenshot link is hidden from assistive tech, so it's checked
      // on its own below
      for (const link of await card.getByRole("link").all()) {
        await expect(link).toHaveAccessibleName(/\S/);
        await expect(link).toHaveAttribute("href", /^https:\/\//);
        await expect(link).toHaveAttribute("target", "_blank");
      }

      const imageLink = card.locator('a[aria-hidden="true"]');
      await expect(imageLink).toHaveAttribute("href", /^https:\/\//);
      await expect(imageLink).toHaveAttribute("target", "_blank");
    }
  });

  test("loads every screenshot at the right size", async ({ page }) => {
    await page.goto("/projects");

    const images = await page.locator("article img").all();
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      // one of the two srcset widths, picked for the screen's pixel density
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc))
        .toMatch(/\/projects\/[a-z0-9-]+?(-640)?\.webp$/);
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  });
});

test("fetches only the first screenshot up front", async ({ page }) => {
  await page.goto("/projects");

  const images = page.locator("article img");
  await expect(images.first()).toHaveAttribute("loading", "eager");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.nth(1)).toHaveAttribute("loading", "lazy");
});
