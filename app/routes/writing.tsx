import { Rss } from "lucide-react";
import { Link, useLoaderData, type MetaFunction } from "react-router";
import { Navigation } from "../components/nav";
import Sky from "../components/sky";
import { RSS_PATH } from "../lib/feeds";
import { WRITING_PATH, formatPostDate, postPath } from "../lib/posts";
import { getPosts } from "../lib/posts.server";
import { seo } from "../lib/seo";

// runs at build time: the list is prerendered into /writing
export function loader() {
  return { posts: getPosts() };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData }) =>
  seo({
    title: "Writing | Casey Kelly-Ajbani",
    path: WRITING_PATH,
    description:
      "Posts by Casey Kelly-Ajbani, a senior software engineer in Denver, CO.",
    // an empty list is thin content, so keep it out of search results (and
    // the sitemap) until the first post is published
    noindex: !loaderData?.posts.length,
  });

export default function Writing() {
  const { posts } = useLoaderData<typeof loader>();

  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-linear-to-tl from-black via-zinc-600/20 to-black">
      {/* fixed to the viewport, so the starfield stays the size of the
          screen however long the list gets */}
      <div className="fixed inset-0 -z-10">
        <Sky className="opacity-70" />
      </div>
      <Navigation />
      <div className="w-full max-w-2xl px-6 py-24 mx-auto md:py-32">
        <h1 className="text-3xl text-white opacity-0 font-display sm:text-4xl animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100">
          Writing
        </h1>
        {posts.length === 0 ? (
          <p className="mt-6 text-sm leading-relaxed text-zinc-400">
            No posts yet. Subscribe to the RSS feed to hear when the first one
            is published.
          </p>
        ) : (
          <ol className="mt-10 border-y divide-y border-zinc-800 divide-zinc-800">
            {posts.map((post) => (
              <li key={post.slug}>
                <article className="relative py-6 group">
                  <time
                    dateTime={post.date}
                    className="text-xs tracking-wide text-zinc-500"
                  >
                    {formatPostDate(post.date)}
                  </time>
                  <h2 className="mt-1 text-xl duration-200 text-zinc-100 font-display group-hover:text-white">
                    {/* the ::after stretches the link over the whole entry */}
                    <Link
                      to={postPath(post.slug)}
                      prefetch="intent"
                      className="after:absolute after:-inset-x-3 after:inset-y-1 after:rounded-lg focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-indigo-300/70"
                    >
                      {post.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                    {post.description}
                  </p>
                </article>
              </li>
            ))}
          </ol>
        )}
        <Link
          to={RSS_PATH}
          // a file, not a route: load it with a normal browser request
          reloadDocument
          className="inline-flex items-center gap-1.5 px-2 py-1 -mx-2 mt-8 text-sm duration-200 rounded-md text-zinc-400 hover:text-white focus-visible:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70"
        >
          <Rss className="w-4 h-4" aria-hidden="true" />
          RSS feed
        </Link>
      </div>
    </main>
  );
}
