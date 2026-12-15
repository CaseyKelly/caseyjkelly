import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

// a <meta name="robots" ...> tag, whatever order its attributes come in
const ROBOTS_META = /<meta\b[^>]*\bname="robots"[^>]*>/gi;

/**
 * The sitemap.xml for a prerendered build, generated from what the build
 * actually wrote: every page (each `index.html` under `clientDir`, which is
 * how React Router prerenders a path) as an absolute URL on `origin`, except
 * pages whose HTML tells search engines `noindex`. A page whose path is in
 * `lastmod` gets that date (YYYY-MM-DD) as when it last changed.
 *
 * Runs in Node at build time (`buildEnd` in react-router.config.ts); nothing
 * in the app imports it. Reads files and writes none.
 */
export async function sitemap(
  clientDir: string,
  origin: string,
  lastmod: Record<string, string> = {},
): Promise<string> {
  const files = await readdir(clientDir, { recursive: true });
  const pages = files.filter((file) => path.basename(file) === "index.html");

  const paths: string[] = [];
  for (const file of pages) {
    const html = await readFile(path.join(clientDir, file), "utf8");
    if (isNoindex(html)) continue;
    const dir = path.dirname(file);
    paths.push(dir === "." ? "/" : `/${dir.split(path.sep).join("/")}`);
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.sort().map((p) => {
      const changed = lastmod[p] ? `<lastmod>${lastmod[p]}</lastmod>` : "";
      return `  <url><loc>${origin}${p}</loc>${changed}</url>`;
    }),
    "</urlset>",
    "",
  ].join("\n");
}

function isNoindex(html: string): boolean {
  return [...html.matchAll(ROBOTS_META)].some(([tag]) =>
    /\bcontent="[^"]*\bnoindex\b/i.test(tag),
  );
}
