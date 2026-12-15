import type { MetaDescriptor } from "react-router";

// caseyjkelly.com redirects here, so this is the canonical origin
export const SITE_URL = "https://www.caseyjkelly.com";

// what search results and link previews call the site, instead of the domain
export const SITE_NAME = "Casey Kelly-Ajbani";

// the @id of the Person in the home page's structured data, so other pages'
// structured data (a post's author, say) can point at Casey
export const PERSON_ID = `${SITE_URL}/#person`;

// leads with the name so a search for it matches the snippet; kept under
// ~155 characters so Google doesn't cut it off
export const DEFAULT_DESCRIPTION =
  "Casey Kelly-Ajbani is a senior software engineer in Denver, CO, with 10+ years building accessible web products in healthcare, home lending, and streaming.";

interface SeoOptions {
  title: string;
  path: string;
  description?: string;
  /** Open Graph type: "article" for a post */
  type?: "website" | "article";
  /** Keeps the page out of search results */
  noindex?: boolean;
}

/**
 * Title, description, canonical link and Open Graph/Twitter tags for a
 * page. React Router replaces the root's meta with the deepest route's, so
 * every route spreads this rather than inheriting it.
 */
export function seo({
  title,
  path,
  description = DEFAULT_DESCRIPTION,
  type = "website",
  noindex = false,
}: SeoOptions): MetaDescriptor[] {
  const url = `${SITE_URL}${path}`;
  return [
    { title },
    { name: "description", content: description },
    {
      name: "robots",
      content: noindex ? "noindex" : "index, follow, max-image-preview:large",
    },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: type },
    { property: "og:locale", content: "en_US" },
    { property: "og:image", content: `${SITE_URL}/og-image.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "Casey Kelly-Ajbani, Senior Software Engineer in Denver, CO",
    },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:site", content: "@Caseyk819" },
  ];
}
