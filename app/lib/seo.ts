import type { MetaDescriptor } from "react-router";
import { profile } from "./profile";

// caseyjkelly.com redirects here, so this is the canonical origin
export const SITE_URL = "https://www.caseyjkelly.com";

const DEFAULT_DESCRIPTION =
  "Senior software engineer in Denver, CO building accessible web products.";

interface SeoOptions {
  title: string;
  path: string;
  description?: string;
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
}: SeoOptions): MetaDescriptor[] {
  const url = `${SITE_URL}${path}`;
  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "caseyjkelly.com" },
    { property: "og:type", content: "website" },
    { property: "og:locale", content: "en_US" },
    { property: "og:image", content: `${SITE_URL}/og-image.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "Casey Kelly-Ajbani, Senior Software Engineer in Denver, CO",
    },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:site", content: `@${profile.accounts.x.handle}` },
  ];
}

/**
 * Person data so search engines can tie the site to Casey's accounts
 * elsewhere. It lists every account in the profile, including ones no page
 * shows, so a link a page does show can't be missing from it.
 */
export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  alternateName: profile.formerName,
  url: SITE_URL,
  jobTitle: profile.jobTitle,
  address: {
    "@type": "PostalAddress",
    addressLocality: profile.location.city,
    addressRegion: profile.location.region,
    addressCountry: profile.location.country,
  },
  sameAs: Object.values(profile.accounts).map((account) => account.url),
};
