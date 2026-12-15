import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { getPostSlugs } from "./lib/posts.server";

export default [
  index("routes/home.tsx"),
  route("contact", "routes/contact.tsx"),
  route("projects", "routes/projects.tsx"),
  route("writing", "routes/writing.tsx"),
  // A route per post rather than "writing/:slug", so an unknown slug matches
  // "*" like any other unknown URL. Its 404.html was prerendered from "*", and
  // hydrating that as a post page fails for want of the post's loader data.
  ...getPostSlugs().map((slug) =>
    route(`writing/${slug}`, "routes/post.tsx", { id: `post-${slug}` }),
  ),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
