import { existsSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../test-utils";
import Projects, { meta } from "./projects";

const publicDir = join(import.meta.dirname, "../../public");

describe("Projects page", () => {
  it("sets its page title and canonical URL", () => {
    expect(meta()).toEqual(
      expect.arrayContaining([
        { title: "Projects | Casey Kelly-Ajbani" },
        {
          tagName: "link",
          rel: "canonical",
          href: "https://www.caseyjkelly.com/projects",
        },
      ]),
    );
  });

  it("lists every project", () => {
    renderWithRouter(Projects);

    expect(
      screen.getByRole("heading", { level: 1, name: "Projects" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      "FantasyPhish",
      "Curbcut",
      "Kelso Kelly Music",
      "caseyjkelly.com",
    ]);
  });

  it("has both sizes of every screenshot in public/", () => {
    renderWithRouter(Projects);

    const images = screen.getAllByRole("img", { hidden: true });
    expect(images).toHaveLength(
      screen.getAllByRole("heading", { level: 2 }).length,
    );
    for (const image of images) {
      const urls = (image.getAttribute("srcset") ?? "")
        .split(",")
        .map((candidate) => candidate.trim().split(" ")[0]);
      expect(urls).toHaveLength(2);
      for (const url of urls) {
        expect(existsSync(`${publicDir}${url}`), url).toBe(true);
      }
    }
  });
});
