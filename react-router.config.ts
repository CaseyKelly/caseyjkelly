import { rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { RSS_PATH, rss, writingLastmod } from "./app/lib/feeds";
import { postPath } from "./app/lib/posts";
import { getPosts } from "./app/lib/posts.server";
import { SITE_URL } from "./app/lib/seo";
import { sitemap } from "./app/lib/sitemap";

// every page is static content: prerender them all to HTML and ship no server
export default {
  ssr: false,
  // every page in app/routes.ts and every post in posts/, plus the not-found
  // page: getStaticPaths() skips routes with a param ("writing/:slug") and the
  // "*" route, so posts are listed from their files and /404 by name
  prerender: ({ getStaticPaths }) => [
    ...getStaticPaths(),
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

    const posts = getPosts();
    await writeFile(path.join(client, RSS_PATH), rss(posts));
    await writeFile(
      path.join(client, "sitemap.xml"),
      await sitemap(client, SITE_URL, writingLastmod(posts)),
    );
  },
} satisfies Config;
