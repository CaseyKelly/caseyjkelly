import { render, type RenderResult } from "@testing-library/react";
import type { ComponentType } from "react";
import { createRoutesStub } from "react-router";
import type { loader as rootLoader } from "./root";

interface RenderOptions {
  /**
   * What the root route's loader returns (see app/root.tsx), for components
   * that read it, like the Writing links in the nav
   */
  rootData?: ReturnType<typeof rootLoader>;
  /** Stands in for the route's own loader, for useLoaderData() */
  loader?: () => unknown;
}

/**
 * Renders a component inside an in-memory router so its `<Link>`s work, the
 * same way it renders inside the app. With `rootData` or `loader`, the page
 * renders once that data has loaded, so query it with `findBy...`.
 */
export function renderWithRouter(
  Component: ComponentType,
  path = "/",
  { rootData, loader }: RenderOptions = {},
): RenderResult {
  const Stub = createRoutesStub([
    {
      id: "root",
      loader: rootData && (() => rootData),
      children: [{ path, Component, loader }],
    },
  ]);
  return render(<Stub initialEntries={[path]} />);
}
