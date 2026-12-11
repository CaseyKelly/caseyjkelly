import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../test-utils";
import { SubPageShell } from "./sub-page-shell";

function Page() {
  return (
    <SubPageShell heading="Projects">
      <p>Page content</p>
    </SubPageShell>
  );
}

describe("SubPageShell", () => {
  it("makes the heading the page's only h1", () => {
    renderWithRouter(Page);

    expect(
      screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent),
    ).toEqual(["Projects"]);
  });

  it("puts the page's content in the main landmark", () => {
    renderWithRouter(Page);

    expect(
      within(screen.getByRole("main")).getByText("Page content"),
    ).toBeInTheDocument();
  });

  it("links back home", () => {
    renderWithRouter(Page);

    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
