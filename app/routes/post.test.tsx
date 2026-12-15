import { render, screen } from "@testing-library/react";
import {
  createRoutesStub,
  type LoaderFunctionArgs,
  type MetaArgs,
  type MetaDescriptor,
} from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { Post as PostData } from "../lib/posts";
import { getPost } from "../lib/posts.server";
import { ErrorBoundary } from "../root";
import { renderWithRouter } from "../test-utils";
import Post, { loader, meta } from "./post";

vi.mock("../lib/posts.server", () => ({ getPost: vi.fn() }));

const post: PostData = {
  slug: "a-post",
  title: "Testing what matters",
  description: "Why I write the test first.",
  date: "2026-12-01",
  html: "<p>The <strong>body</strong> of the post.</p>",
};

const metaFor = (loaderData: ReturnType<typeof loader> | undefined) =>
  meta({ loaderData } as MetaArgs<typeof loader>);

const jsonLd = (tags: MetaDescriptor[] | undefined) =>
  tags?.find((tag) => "script:ld+json" in tag)?.["script:ld+json" as never];

const load = (slug: string) =>
  loader({ pattern: `/writing/${slug}` } as LoaderFunctionArgs);

describe("Post page", () => {
  it("loads the post its route is for", () => {
    vi.mocked(getPost).mockReturnValue(post);

    expect(load("a-post")).toEqual({ post });
    expect(getPost).toHaveBeenCalledWith("a-post");
  });

  it("is not found when there's no such post", async () => {
    vi.mocked(getPost).mockReturnValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Stub = createRoutesStub([
      { path: "/writing/no-such-post", loader, Component: Post, ErrorBoundary },
    ]);

    render(<Stub initialEntries={["/writing/no-such-post"]} />);

    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(getPost).toHaveBeenCalledWith("no-such-post");
  });

  it("shows the title, the date and the rendered body", async () => {
    renderWithRouter(Post, "/writing/a-post", { loader: () => ({ post }) });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Testing what matters",
      }),
    ).toBeInTheDocument();
    const date = screen.getByText("December 1, 2026");
    expect(date.tagName).toBe("TIME");
    expect(date).toHaveAttribute("datetime", "2026-12-01");
    expect(screen.getByText("body").tagName).toBe("STRONG");
    expect(screen.queryByText(/Updated/)).not.toBeInTheDocument();
  });

  it("shows when the post was updated", async () => {
    renderWithRouter(Post, "/writing/a-post", {
      loader: () => ({ post: { ...post, updated: "2026-12-05" } }),
    });

    expect(await screen.findByText("December 5, 2026")).toHaveAttribute(
      "datetime",
      "2026-12-05",
    );
    expect(screen.getByText(/Updated/)).toBeInTheDocument();
  });

  it("links back to the list of posts", async () => {
    renderWithRouter(Post, "/writing/a-post", { loader: () => ({ post }) });

    expect(
      await screen.findByRole("link", { name: "All writing" }),
    ).toHaveAttribute("href", "/writing");
  });

  it("is titled and described by the post, canonical at its own URL", () => {
    expect(metaFor({ post })).toEqual(
      expect.arrayContaining([
        { title: "Testing what matters | Casey Kelly-Ajbani" },
        { name: "description", content: "Why I write the test first." },
        {
          tagName: "link",
          rel: "canonical",
          href: "https://www.caseyjkelly.com/writing/a-post",
        },
        { name: "robots", content: "index, follow, max-image-preview:large" },
      ]),
    );
  });

  it("is shared as an article with its dates", () => {
    const tags = metaFor({ post: { ...post, updated: "2026-12-05" } });

    expect(tags).toContainEqual({ property: "og:type", content: "article" });
    expect(tags).not.toContainEqual({
      property: "og:type",
      content: "website",
    });
    expect(tags).toContainEqual({
      property: "article:published_time",
      content: "2026-12-01",
    });
    expect(tags).toContainEqual({
      property: "article:modified_time",
      content: "2026-12-05",
    });
  });

  it("describes the post as a BlogPosting by Casey", () => {
    expect(jsonLd(metaFor({ post }))).toEqual({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: "Testing what matters",
      description: "Why I write the test first.",
      datePublished: "2026-12-01",
      // never updated, so last modified when published
      dateModified: "2026-12-01",
      url: "https://www.caseyjkelly.com/writing/a-post",
      mainEntityOfPage: "https://www.caseyjkelly.com/writing/a-post",
      image: "https://www.caseyjkelly.com/og-image.png",
      inLanguage: "en-US",
      author: {
        "@type": "Person",
        "@id": "https://www.caseyjkelly.com/#person",
        name: "Casey Kelly-Ajbani",
        url: "https://www.caseyjkelly.com/",
      },
    });
  });

  it("dates the BlogPosting's last change by its updated date", () => {
    expect(
      jsonLd(metaFor({ post: { ...post, updated: "2026-12-05" } })),
    ).toMatchObject({ dateModified: "2026-12-05" });
  });

  it("keeps a missing post out of search results", () => {
    expect(metaFor(undefined)).toEqual([
      { title: "Page not found | Casey Kelly-Ajbani" },
      { name: "robots", content: "noindex" },
    ]);
  });
});
