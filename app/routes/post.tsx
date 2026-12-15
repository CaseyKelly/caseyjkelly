import { ArrowLeft } from "lucide-react";
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { Navigation } from "../components/nav";
import Sky from "../components/sky";
import {
  WRITING_PATH,
  formatPostDate,
  lastModified,
  postPath,
  type PostMeta,
} from "../lib/posts";
import { getPost } from "../lib/posts.server";
import { profile } from "../lib/profile";
import { PERSON_ID, SITE_URL, seo } from "../lib/seo";

// Runs at build time for each post in posts/. Every post has its own route
// (see app/routes.ts), so the slug is the end of the route's path.
export function loader({ pattern }: LoaderFunctionArgs) {
  const post = getPost(pattern.split("/").at(-1) ?? "");
  // only in dev, for a post deleted since the server started
  if (!post) throw data(null, { status: 404 });
  return { post };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  // the loader threw, so the root error boundary is showing
  if (!loaderData) {
    return [
      { title: "Page not found | Casey Kelly-Ajbani" },
      { name: "robots", content: "noindex" },
    ];
  }
  const { post } = loaderData;
  return [
    ...seo({
      title: `${post.title} | Casey Kelly-Ajbani`,
      path: postPath(post.slug),
      description: post.description,
      type: "article",
    }),
    { property: "article:published_time", content: post.date },
    { property: "article:modified_time", content: lastModified(post) },
    { property: "article:author", content: `${SITE_URL}/` },
    { "script:ld+json": blogPosting(post) },
  ];
};

/**
 * BlogPosting structured data, with Casey as the author by the same @id the
 * home page gives the Person, so search engines can tie the post to them.
 */
function blogPosting(post: PostMeta) {
  const url = SITE_URL + postPath(post.slug);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: lastModified(post),
    url,
    mainEntityOfPage: url,
    image: `${SITE_URL}/og-image.png`,
    inLanguage: "en-US",
    author: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: profile.name,
      url: `${SITE_URL}/`,
    },
  };
}

export default function Post() {
  const { post } = useLoaderData<typeof loader>();

  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-linear-to-tl from-black via-zinc-600/20 to-black">
      {/* fixed to the viewport, so the starfield stays the size of the
          screen however long the post is */}
      <div className="fixed inset-0 -z-10">
        <Sky className="opacity-40" />
      </div>
      <Navigation />
      <article className="w-full max-w-2xl px-6 py-24 mx-auto md:py-32">
        <header>
          <p className="text-sm text-zinc-500">
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            {post.updated && (
              <>
                {" · Updated "}
                <time dateTime={post.updated}>
                  {formatPostDate(post.updated)}
                </time>
              </>
            )}
          </p>
          <h1 className="mt-3 text-3xl text-white font-display text-balance sm:text-4xl md:text-5xl">
            {post.title}
          </h1>
        </header>
        <div
          className="mt-10 prose prose-zinc prose-invert max-w-none prose-headings:font-display prose-headings:font-semibold prose-a:text-indigo-300 prose-a:underline-offset-2 hover:prose-a:text-indigo-200 prose-pre:border prose-pre:border-zinc-800 prose-pre:bg-zinc-900/80"
          // rendered from the post's Markdown at build time
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
        <footer className="pt-8 mt-16 border-t border-zinc-800">
          <Link
            to={WRITING_PATH}
            className="inline-flex items-center gap-1.5 px-2 py-1 -mx-2 text-sm duration-200 rounded-md text-zinc-400 hover:text-white focus-visible:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All writing
          </Link>
        </footer>
      </article>
    </main>
  );
}
