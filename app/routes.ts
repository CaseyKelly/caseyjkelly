import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { getPostSlugs } from "./lib/posts.server";

export default [
  index("routes/home.tsx"),
  route("contact", "routes/contact.tsx"),
  route("projects", "routes/projects.tsx"),
  route("writing", "routes/writing.tsx"),
  // With ssr: false, React Router fails the build if a route with a loader
  // has no prerendered page, so the post route only exists once there's a
  // post in posts/ to prerender it for
  ...(getPostSlugs().length > 0
    ? [route("writing/:slug", "routes/post.tsx")]
    : []),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
