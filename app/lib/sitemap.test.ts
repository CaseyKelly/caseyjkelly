import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sitemap } from "./sitemap";

const ORIGIN = "https://example.com";

let clientDir: string;

beforeEach(async () => {
  clientDir = await mkdtemp(path.join(tmpdir(), "sitemap-"));
});

afterEach(async () => {
  await rm(clientDir, { recursive: true, force: true });
});

/** Writes an HTML file into the build, with `head` inside its <head>. */
async function html(file: string, head = "") {
  const full = path.join(clientDir, file);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(
    full,
    `<!DOCTYPE html><html><head>${head}</head><body></body></html>`,
  );
}

const urls = (xml: string) =>
  [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => loc);

describe("sitemap", () => {
  it("lists every prerendered page as an absolute URL", async () => {
    await html("index.html");
    await html("projects/index.html");
    await html("contact/index.html");

    expect(urls(await sitemap(clientDir, ORIGIN))).toEqual([
      "https://example.com/",
      "https://example.com/contact",
      "https://example.com/projects",
    ]);
  });

  it("lists a nested page by its full path", async () => {
    await html("writing/first-post/index.html");

    expect(urls(await sitemap(clientDir, ORIGIN))).toEqual([
      "https://example.com/writing/first-post",
    ]);
  });

  it("leaves out a page that tells search engines not to index it", async () => {
    await html("index.html");
    await html("drafts/index.html", '<meta name="robots" content="noindex"/>');

    expect(urls(await sitemap(clientDir, ORIGIN))).toEqual([
      "https://example.com/",
    ]);
  });

  it("keeps a page whose robots tag lets search engines index it", async () => {
    await html(
      "index.html",
      '<meta name="robots" content="index, follow, max-image-preview:large"/>',
    );

    expect(urls(await sitemap(clientDir, ORIGIN))).toEqual([
      "https://example.com/",
    ]);
  });

  it("ignores HTML that isn't a page", async () => {
    await html("index.html");
    await html("404.html");
    await html("__spa-fallback.html");

    expect(urls(await sitemap(clientDir, ORIGIN))).toEqual([
      "https://example.com/",
    ]);
  });

  it("dates only the pages it's given a date for", async () => {
    await html("index.html");
    await html("writing/first-post/index.html");

    const xml = await sitemap(clientDir, ORIGIN, {
      "/writing/first-post": "2026-12-01",
      "/writing/not-built": "2026-12-02",
    });

    expect(xml).toContain("<url><loc>https://example.com/</loc></url>");
    expect(xml).toContain(
      "<url><loc>https://example.com/writing/first-post</loc><lastmod>2026-12-01</lastmod></url>",
    );
    expect(xml).not.toContain("not-built");
  });

  it("writes a sitemaps.org URL set", async () => {
    await html("index.html");

    expect(await sitemap(clientDir, ORIGIN)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "  <url><loc>https://example.com/</loc></url>",
        "</urlset>",
        "",
      ].join("\n"),
    );
  });
});
