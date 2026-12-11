import { render, screen } from "@testing-library/react";
import { createRoutesStub, data } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { getPostSlugs } from "./lib/posts.server";
import { ErrorBoundary, links, loader } from "./root";

vi.mock("./lib/posts.server", () => ({ getPostSlugs: vi.fn(() => []) }));

// throws from the loader, where React Router turns a thrown data() into a
// route error response, the way a missing page reaches the boundary
function renderThrowing(error: unknown) {
  const Stub = createRoutesStub([
    {
      path: "/",
      loader: () => {
        throw error;
      },
      Component: () => null,
      ErrorBoundary,
    },
  ]);
  return render(<Stub />);
}

describe("root ErrorBoundary", () => {
  it("shows the not-found page for a 404 response", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    renderThrowing(data(null, { status: 404 }));

    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });

  it("shows a generic message and logs anything else", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const error = new Error("boom");

    renderThrowing(error);

    expect(
      await screen.findByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("boom")).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(error);
  });
});

describe("root loader", () => {
  it("tells the nav whether there's a post to link to", () => {
    expect(loader()).toEqual({ hasPosts: false });

    vi.mocked(getPostSlugs).mockReturnValue(["a-post"]);
    expect(loader()).toEqual({ hasPosts: true });
  });
});

describe("root links", () => {
  it("points browsers and feed readers at the RSS feed from every page", () => {
    expect(links()).toContainEqual({
      rel: "alternate",
      type: "application/rss+xml",
      title: "Casey Kelly-Ajbani",
      href: "/rss.xml",
    });
  });
});
