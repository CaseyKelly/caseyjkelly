import { readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Config } from "@react-router/dev/config";
import {
  RSS_PATH,
  addToSitemap,
  rss,
  writingSitemapEntries,
} from "./app/lib/feeds";
import { WRITING_PATH, postPath } from "./app/lib/posts";
import { getPosts } from "./app/lib/posts.server";

// every page is static content: prerender them all to HTML and ship no server
export default {
  ssr: false,
  // every post in posts/ gets a page, so publishing one means adding a file
  prerender: () => [
    "/",
    "/contact",
    "/projects",
    WRITING_PATH,
    ...getPosts().map((post) => postPath(post.slug)),
    "/404",
  ],
  async buildEnd({ reactRouterConfig }) {
    const client = path.join(reactRouterConfig.buildDirectory, "client");

    // Vercel serves build/client/404.html for unknown paths, so move the
    // prerendered not-found page there instead of leaving it at /404/
    await rename(
      path.join(client, "404", "index.html"),
      path.join(client, "404.html"),
    );
    await rm(path.join(client, "404"), { recursive: true });

    // the feed and the posts' sitemap entries come from the same posts the
    // pages were prerendered from
    const posts = getPosts();
    await writeFile(path.join(client, RSS_PATH), rss(posts));
    const sitemap = path.join(client, "sitemap.xml");
    await writeFile(
      sitemap,
      addToSitemap(
        await readFile(sitemap, "utf8"),
        writingSitemapEntries(posts),
      ),
    );
  },
} satisfies Config;
