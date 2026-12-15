import { useRouteLoaderData } from "react-router";
import type { loader } from "../root";

/**
 * Whether any post is published. Links to /writing stay hidden until one is,
 * so the site doesn't point visitors (or crawlers) at an empty page.
 */
export function useHasPosts(): boolean {
  return useRouteLoaderData<typeof loader>("root")?.hasPosts ?? false;
}
