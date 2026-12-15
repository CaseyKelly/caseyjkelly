import { screen, within } from "@testing-library/react";
import { Link } from "react-router";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../test-utils";
import { describeProjects, ProjectList, type Project } from "./project-list";

function project(overrides: Partial<Project> = {}): Project {
  return {
    name: "Alpha",
    pitch: "The first one",
    summary: "Alpha, a first thing",
    description: "Alpha does a first thing.",
    screenshot: { file: "alpha", alt: "Alpha's home page" },
    stack: ["TypeScript"],
    source: "https://github.com/example/alpha",
    ...overrides,
  };
}

function renderProjects(projects: Project[]) {
  renderWithRouter(() => <ProjectList projects={projects} />);
}

function projectCard(name: string) {
  const heading = screen.getByRole("heading", { level: 2, name });
  return within(heading.closest("article") as HTMLElement);
}

describe("ProjectList", () => {
  it("links a Project with a live site to it and to its source", () => {
    renderProjects([
      project({
        live: { href: "https://alpha.example.com", label: "Visit alpha" },
      }),
    ]);
    const card = projectCard("Alpha");

    const live = card.getByRole("link", { name: "Visit alpha" });
    expect(live).toHaveAttribute("href", "https://alpha.example.com");
    expect(live).toHaveAttribute("target", "_blank");

    const source = card.getByRole("link", { name: "View source" });
    expect(source).toHaveAttribute("href", "https://github.com/example/alpha");
    expect(source).toHaveAttribute("target", "_blank");

    // the screenshot link duplicates the live link, so it is hidden from
    // assistive tech and skipped by keyboard focus
    const imageLink = card.getByAltText("Alpha's home page").closest("a");
    expect(imageLink).toHaveAttribute("href", "https://alpha.example.com");
    expect(imageLink).toHaveAttribute("target", "_blank");
    expect(imageLink).toHaveAttribute("aria-hidden", "true");
    expect(imageLink).toHaveAttribute("tabindex", "-1");
  });

  it("links a Project without a live site only to its source", () => {
    renderProjects([project()]);
    const card = projectCard("Alpha");

    expect(card.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "View source",
    ]);
    const imageLink = card.getByAltText("Alpha's home page").closest("a");
    expect(imageLink).toHaveAttribute(
      "href",
      "https://github.com/example/alpha",
    );
    expect(imageLink).toHaveAttribute("aria-hidden", "true");
  });

  it("serves each screenshot at two sizes from its file name", () => {
    renderProjects([project()]);

    const image = projectCard("Alpha").getByAltText("Alpha's home page");
    expect(image).toHaveAttribute("src", "/projects/alpha.webp");
    // a 640w variant for phones, the full 1280w image otherwise
    expect(image).toHaveAttribute(
      "srcset",
      "/projects/alpha-640.webp 640w, /projects/alpha.webp 1280w",
    );
    expect(image).toHaveAttribute("width", "1280");
    expect(image).toHaveAttribute("height", "800");
  });

  it("loads only the first screenshot eagerly", () => {
    renderProjects([
      project(),
      project({ name: "Beta" }),
      project({ name: "Gamma" }),
    ]);

    const [first, ...rest] = screen.getAllByRole("img", { hidden: true });
    expect(first).toHaveAttribute("loading", "eager");
    expect(first).toHaveAttribute("fetchpriority", "high");
    expect(rest).toHaveLength(2);
    for (const image of rest) {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).not.toHaveAttribute("fetchpriority");
    }
  });

  it("shows a status only on Projects that have one", () => {
    renderProjects([
      project(),
      project({ name: "Beta", status: "Currently building" }),
    ]);

    expect(
      projectCard("Beta").getByText("Currently building"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Currently building")).toHaveLength(1);
  });

  it("shows stats as labelled values, however many there are", () => {
    const stats = [
      { value: "10+", label: "players" },
      { value: "3", label: "seasons" },
      { value: "1,000+", label: "games" },
    ];
    renderProjects([project({ stats })]);
    const card = projectCard("Alpha");

    for (const { value, label } of stats) {
      const term = card.getByText(label);
      expect(term.tagName).toBe("DT");
      expect(term.nextElementSibling).toHaveTextContent(value);
    }
  });

  it("lists what each Project is built with", () => {
    renderProjects([project({ stack: ["TypeScript", "React", "Vitest"] })]);

    const stack = projectCard("Alpha").getByRole("list", {
      name: "Built with",
    });
    expect(
      within(stack)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["TypeScript", "React", "Vitest"]);
  });

  it("keeps links written into a description", () => {
    renderProjects([
      project({
        description: (
          <>
            Built with{" "}
            <Link to="https://github.com/example-friend" target="_blank">
              @example-friend
            </Link>
            .
          </>
        ),
      }),
    ]);

    const link = projectCard("Alpha").getByRole("link", {
      name: "@example-friend",
    });
    expect(link).toHaveAttribute("href", "https://github.com/example-friend");
    expect(link).toHaveAttribute("target", "_blank");
  });
});

describe("describeProjects", () => {
  it("joins the summaries, marking unfinished Projects as in progress", () => {
    expect(
      describeProjects([
        project({ summary: "Alpha, a first thing" }),
        project({ summary: "Beta, a second thing", status: "Building" }),
        project({ summary: "this site" }),
      ]),
    ).toBe(
      "Alpha, a first thing; Beta, a second thing, in progress; and this site",
    );
  });

  it("uses a lone summary as it is", () => {
    expect(describeProjects([project({ summary: "Alpha, a thing" })])).toBe(
      "Alpha, a thing",
    );
  });
});
