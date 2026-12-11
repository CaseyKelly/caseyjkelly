import { screen, within } from "@testing-library/react";
import type { MetaArgs } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { PostMeta } from "../lib/posts";
import { getPosts } from "../lib/posts.server";
import { renderWithRouter } from "../test-utils";
import Writing, { loader, meta } from "./writing";

vi.mock("../lib/posts.server", () => ({ getPosts: vi.fn(() => []) }));

const posts: PostMeta[] = [
  {
    slug: "newer-post",
    title: "The newer post",
    description: "What's new.",
    date: "2026-12-01",
  },
  {
    slug: "older-post",
    title: "The older post",
    description: "What's old.",
    date: "2026-11-02",
  },
];

const metaFor = (loaderData: ReturnType<typeof loader>) =>
  meta({ loaderData } as MetaArgs<typeof loader>);

describe("Writing index", () => {
  it("loads every post's metadata at build time", () => {
    vi.mocked(getPosts).mockReturnValue(posts);

    expect(loader()).toEqual({ posts });
  });

  it("lists posts in the order loaded, newest first, linking to each", async () => {
    renderWithRouter(Writing, "/writing", { loader: () => ({ posts }) });

    const entries = await screen.findAllByRole("article");
    expect(
      entries.map((e) => within(e).getByRole("heading").textContent),
    ).toEqual(["The newer post", "The older post"]);

    const first = within(entries[0]);
    expect(first.getByRole("link", { name: "The newer post" })).toHaveAttribute(
      "href",
      "/writing/newer-post",
    );
    expect(first.getByText("What's new.")).toBeInTheDocument();
    const date = first.getByText("December 1, 2026");
    expect(date.tagName).toBe("TIME");
    expect(date).toHaveAttribute("datetime", "2026-12-01");
  });

  it("says there's nothing yet before the first post", async () => {
    renderWithRouter(Writing, "/writing", { loader: () => ({ posts: [] }) });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Writing" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^No posts yet\./)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("links to the RSS feed", async () => {
    renderWithRouter(Writing, "/writing", { loader: () => ({ posts }) });

    expect(
      await screen.findByRole("link", { name: "RSS feed" }),
    ).toHaveAttribute("href", "/rss.xml");
  });

  it("sets its title and canonical URL", () => {
    expect(metaFor({ posts })).toEqual(
      expect.arrayContaining([
        { title: "Writing | Casey Kelly-Ajbani" },
        {
          tagName: "link",
          rel: "canonical",
          href: "https://www.caseyjkelly.com/writing",
        },
      ]),
    );
  });

  it("stays out of search results until it has a post", () => {
    expect(metaFor({ posts: [] })).toContainEqual({
      name: "robots",
      content: "noindex",
    });
    expect(metaFor({ posts })).toContainEqual({
      name: "robots",
      content: "index, follow, max-image-preview:large",
    });
  });
});
