import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../test-utils";
import Home, { meta } from "./home";

describe("Home page", () => {
  it("shows the name as a single accessible heading", () => {
    renderWithRouter(Home);

    expect(
      screen.getByRole("heading", { level: 1, name: "casey kelly-ajbani" }),
    ).toBeInTheDocument();
  });

  it("puts the name in the heading's text once, for search engines", () => {
    renderWithRouter(Home);

    // the shine overlay is drawn by CSS, so it adds no second copy
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /^casey kelly-ajbani$/,
    );
  });

  it("describes the site, the profile page and Casey as linked data", () => {
    const ld = meta().find((tag) => "script:ld+json" in tag) as {
      "script:ld+json": { "@graph": Record<string, unknown>[] };
    };
    const graph = ld["script:ld+json"]["@graph"];
    const byType = (type: string) => graph.find((n) => n["@type"] === type);

    expect(byType("WebSite")).toMatchObject({
      name: "Casey Kelly-Ajbani",
      url: "https://www.caseyjkelly.com/",
    });
    expect(byType("Person")).toMatchObject({
      name: "Casey Kelly-Ajbani",
      alternateName: "Casey Kelly",
      sameAs: expect.arrayContaining([
        "https://github.com/CaseyKelly",
        "https://www.linkedin.com/in/caseyjkelly",
      ]),
    });
    expect(byType("ProfilePage")).toMatchObject({
      mainEntity: { "@id": byType("Person")?.["@id"] },
    });
  });

  it.each([
    ["Projects", "/projects", null],
    ["Resume", "/CaseyKellyAjbaniResume.pdf", "_blank"],
    ["GitHub", "https://github.com/CaseyKelly", "_blank"],
    ["LinkedIn", "https://www.linkedin.com/in/caseyjkelly", "_blank"],
    ["Contact", "/contact", null],
  ])("links to %s", (name, href, target) => {
    renderWithRouter(Home);
    const nav = screen.getByRole("navigation", { name: "Primary" });

    const link = within(nav).getByRole("link", { name });
    expect(link).toHaveAttribute("href", href);
    if (target) {
      expect(link).toHaveAttribute("target", target);
    } else {
      expect(link).not.toHaveAttribute("target");
    }
  });

  it("has exactly the five primary links", () => {
    renderWithRouter(Home);
    const nav = screen.getByRole("navigation", { name: "Primary" });

    expect(within(nav).getAllByRole("link")).toHaveLength(5);
  });

  it("links to Writing, after Projects, once there's a post", async () => {
    renderWithRouter(Home, "/", { rootData: { hasPosts: true } });
    const nav = await screen.findByRole("navigation", { name: "Primary" });

    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Projects",
      "Writing",
      "Resume",
      "GitHub",
      "LinkedIn",
      "Contact",
    ]);
    expect(links[1]).toHaveAttribute("href", "/writing");
    expect(links[1]).not.toHaveAttribute("target");
  });

  it("leaves Writing out while there are no posts", async () => {
    renderWithRouter(Home, "/", { rootData: { hasPosts: false } });
    const nav = await screen.findByRole("navigation", { name: "Primary" });

    expect(
      within(nav).queryByRole("link", { name: "Writing" }),
    ).not.toBeInTheDocument();
  });

  it("is titled with Casey's name and canonical at the site root", () => {
    expect(meta()).toEqual(
      expect.arrayContaining([
        { title: "Casey Kelly-Ajbani | Senior Software Engineer in Denver" },
        {
          tagName: "link",
          rel: "canonical",
          href: "https://www.caseyjkelly.com/",
        },
      ]),
    );
  });

  it("introduces Casey", () => {
    renderWithRouter(Home);

    expect(
      screen.getByText(/Senior software engineer in Denver, CO/),
    ).toBeInTheDocument();
  });

  it("keeps the animated tagline out of the accessibility tree", () => {
    renderWithRouter(Home);

    const tagline = screen.getByText("accessible interfaces").closest("p");
    expect(tagline).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Home intro", () => {
  // jsdom's matchMedia matches nothing, which would skip the intro; match
  // every query so it runs with motion allowed and a fine pointer
  beforeEach(() => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );
  });

  it("finds every element it animates", () => {
    const warn = vi.spyOn(console, "warn");

    renderWithRouter(Home);

    const gsapWarnings = warn.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.startsWith("GSAP"));
    expect(gsapWarnings).toEqual([]);
  });

  it("takes over every hidden part of the hero from the CSS fallback", () => {
    const { container } = renderWithRouter(Home);

    // anything left on the fallback means the intro never reveals it
    const leftBehind = Array.from(
      container.querySelectorAll<HTMLElement>(".intro-hidden"),
    )
      .filter((element) => element.style.animation !== "none")
      .map((element) => element.outerHTML.slice(0, 80));
    expect(leftBehind).toEqual([]);
  });
});
