import type { Page } from "@playwright/test";
import { getPosts } from "../app/lib/posts.server";
import { expect, test } from "./fixtures";

interface Cursor {
  x: number;
  y: number;
}

/**
 * Points the cursor at a place until the name has leaned toward it and come to
 * rest. The place is asked for again before every move, as it may be on the name.
 */
async function leanToward(
  page: Page,
  place: () => Cursor | Promise<Cursor>,
): Promise<void> {
  const heading = page.getByRole("heading", { level: 1 });
  let tilt = "";
  await expect
    .poll(
      async () => {
        const { x, y } = await place();
        // whole pixels, or aiming at the name chases ever smaller moves of it
        await page.mouse.move(Math.round(x), Math.round(y));
        const before = tilt;
        tilt = await heading.evaluate((el) => getComputedStyle(el).transform);
        // it stays flat until the stardust has gone from it
        return tilt.startsWith("matrix3d") && tilt === before;
      },
      { timeout: 10_000 },
    )
    .toBe(true);
}

test.describe("homepage", () => {
  test("renders the name, summary and primary navigation", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(
      "Casey Kelly-Ajbani | Senior Software Engineer in Denver",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "casey kelly-ajbani" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Senior software engineer in Denver, CO/),
    ).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link")).toHaveText([
      "Projects",
      // linked once there's a post to read
      ...(getPosts().length > 0 ? ["Writing"] : []),
      "Resume",
      "GitHub",
      "LinkedIn",
      "Contact",
    ]);
    await expect(nav.getByRole("link", { name: "Resume" })).toHaveAttribute(
      "href",
      "/CaseyKellyAjbaniResume.pdf",
    );
    await expect(nav.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/CaseyKelly",
    );
    await expect(nav.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/caseyjkelly",
    );
  });

  test("uses the Cal Sans display font for the name", async ({ page }) => {
    await page.goto("/");

    const heading = page.getByRole("heading", { level: 1 });
    const family = await heading.evaluate(
      (el) => getComputedStyle(el).fontFamily,
    );
    const normalize = (name: string) => name.toLowerCase().replace(/\s/g, "");
    expect(normalize(family)).toContain("calsans");
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() =>
      Array.from(document.fonts).some(
        (font) =>
          font.family.toLowerCase().replace(/\s/g, "").includes("calsans") &&
          font.status === "loaded",
      ),
    );
    expect(loaded).toBe(true);
  });

  test("sweeps a shine across the name without repeating it in the text", async ({
    page,
  }) => {
    await page.goto("/");

    const heading = page.getByRole("heading", { level: 1 });
    const shine = await heading.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      return {
        drawn: after.content !== "none",
        text: el.dataset.shine,
        breaks: after.whiteSpace,
        animation: after.animationName,
      };
    });
    // the overlay breaks where the heading does, a line to each name
    expect(shine).toEqual({
      drawn: true,
      text: "casey\nkelly-ajbani",
      breaks: "pre-line",
      animation: "shine",
    });
    expect(
      await heading.evaluate((el) => el.textContent?.replace(/\s/g, " ")),
    ).toBe("casey kelly-ajbani");
  });

  test("keeps the whole name on the page when its letters are spaced out", async ({
    page,
  }) => {
    await page.goto("/");

    // the spacing a visitor may set for themselves (WCAG 1.4.12)
    await page.addStyleTag({
      content: `* {
        letter-spacing: 0.12em !important;
        word-spacing: 0.16em !important;
        line-height: 1.5 !important;
      }`,
    });
    const cutOff = await page
      .locator("[data-char]")
      .evaluateAll((letters) =>
        letters
          .filter(
            (letter) =>
              letter.getBoundingClientRect().right >
              document.documentElement.clientWidth,
          )
          .map((letter) => letter.textContent),
      );
    expect(cutOff).toEqual([]);
  });

  test("keeps the name in its place as it leans toward the cursor", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "there is no cursor on a phone");
    // the bigger the screen the bigger the name, and the further it can swing
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto("/");

    await leanToward(page, () => ({ x: 2550, y: 10 }));

    const name = await page.locator("[data-char]").evaluateAll((letters) => {
      const boxes = letters.map((letter) => letter.getBoundingClientRect());
      return {
        left: Math.min(...boxes.map(({ left }) => left)),
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
      };
    });
    const tagline = await page.locator("[data-tagline]").boundingBox();
    expect(name.left).toBeGreaterThan(0);
    expect(name.bottom).toBeLessThan((tagline?.y ?? 0) - 10);
  });

  test("lifts the letter under the cursor furthest", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "there is no cursor on a phone");
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto("/");
    const letters = page.locator("[data-char]");
    // narrow, with another just like it alongside
    const secondL = 8;
    await expect(letters.nth(secondL)).toHaveText("l");

    // the letter moves as the name leans, so aim at where it has got to
    await leanToward(page, async () => {
      const box = await letters.nth(secondL).boundingBox();
      if (!box) throw new Error("the letter isn't on the page");
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });

    const lifts = await letters.evaluateAll((all) =>
      all.map(
        (letter) => -new DOMMatrix(getComputedStyle(letter).transform).m42,
      ),
    );
    expect(lifts.indexOf(Math.max(...lifts))).toBe(secondL);
  });

  test("draws the starfield", async ({ page }) => {
    await page.goto("/");

    const canvas = page.locator("canvas");
    await expect(canvas).toHaveCount(1);
    const box = await canvas.boundingBox();
    expect(box?.width).toBeGreaterThan(0);
    expect(box?.height).toBeGreaterThan(0);

    // some pixel has been painted once the intro has started. A WebGL canvas
    // only holds its picture during the frame that drew it, so copy it out
    // inside a frame, after the sky's own callback has run
    await expect
      .poll(() =>
        canvas.evaluate(
          (el: HTMLCanvasElement) =>
            new Promise<boolean>((resolve) => {
              requestAnimationFrame(() => {
                const copy = document.createElement("canvas");
                copy.width = el.width;
                copy.height = el.height;
                const ctx = copy.getContext("2d");
                if (!ctx) return resolve(false);
                ctx.drawImage(el, 0, 0);
                const { data } = ctx.getImageData(0, 0, el.width, el.height);
                for (let i = 3; i < data.length; i += 4) {
                  if (data[i] > 0) return resolve(true);
                }
                resolve(false);
              });
            }),
        ),
      )
      .toBe(true);
  });

  test("shows the hero when the sky can't be drawn", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto("/");

    // the intro doesn't wait for a burst that will never come
    await expect(page.locator("[data-char]").first()).toHaveCSS(
      "opacity",
      "1",
      { timeout: 2500 },
    );
    await expect(
      page.getByRole("navigation", { name: "Primary" }),
    ).toBeVisible();
  });

  test("still shows everything with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    // the fade-in animations are skipped, so content is visible immediately
    await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(page.locator("[data-char]").first()).toHaveCSS("opacity", "1");
    // and so are the mountains, with nothing tracing them in. The light is
    // only in the page once the trace has been set going
    const light = page.locator("[data-mountains-light]");
    await expect(light).toBeAttached();
    await expect(light).toBeHidden();
    const peaks = page.locator("[data-mountains-peaks]");
    await expect(peaks).toHaveCSS("opacity", "1");
    await expect(peaks).toHaveCSS("animation-name", "none");
  });

  test("traces the mountains in and leaves them uncovered", async ({
    page,
  }) => {
    await page.goto("/");

    // the light shows while the trace runs, with the mountains opening
    // behind it, and is out of sight again when it has run off both sides
    const light = page.locator("[data-mountains-light]");
    await expect(light).toHaveCSS("visibility", "visible");
    await expect(page.locator("[data-mountains-peaks]")).toHaveCSS(
      "animation-name",
      "mountains-trace",
    );
    await expect(light).toHaveCSS("visibility", "hidden", { timeout: 8000 });
    for (const part of ["dusk", "peaks", "foothills"]) {
      const ridges = page.locator(`[data-mountains-${part}]`);
      await expect(ridges).toHaveCSS("opacity", "1");
      // the mask that opened over them is gone, not left wide open
      await expect(ridges).toHaveCSS("mask-image", "none");
    }
    // every light in the city is on, as bright as its shape asks to be
    const lights = page.locator("[data-city] .animate-city-lights");
    await expect
      .poll(() =>
        lights.evaluateAll(
          (shapes) =>
            shapes.length > 0 &&
            shapes.every(
              (shape) =>
                getComputedStyle(shape).opacity ===
                (shape.getAttribute("opacity") ?? "1"),
            ),
        ),
      )
      .toBe(true);
  });

  test("reveals the page and cycles the tagline", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("link", { name: "Contact" })).toBeVisible();
    await expect(page.locator("[data-summary]")).toHaveCSS("opacity", "1");
    const specialty = page.locator("[data-specialty]");
    await expect(specialty).toHaveText("accessible interfaces");
    // the next specialty decodes in a few seconds after the intro
    await expect(specialty).toHaveText("reliable backend services", {
      timeout: 10_000,
    });
  });

  test("navigates to Projects and back", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL("/projects");
    await expect(
      page.getByRole("heading", { level: 1, name: "Projects" }),
    ).toBeVisible();
    // a client-side navigation updates the route's meta tags too
    await expect(page).toHaveTitle("Projects | Casey Kelly-Ajbani");

    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("navigates to Contact", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL("/contact");
    await expect(
      page.getByRole("heading", { level: 1, name: "Get in touch" }),
    ).toBeVisible();
  });

  test("opens the resume in a new tab", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("link", { name: "Resume" })).toHaveAttribute(
      "target",
      "_blank",
    );
    const response = await page.request.get("/CaseyKellyAjbaniResume.pdf");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    const body = await response.body();
    expect(body.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
