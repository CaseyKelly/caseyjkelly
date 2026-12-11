import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../test-utils";
import { Navigation } from "./nav";

describe("Navigation", () => {
  it("links back to the homepage", () => {
    renderWithRouter(Navigation);

    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("has no Writing link until there's a post", () => {
    renderWithRouter(Navigation);

    expect(
      screen.queryByRole("link", { name: "Writing" }),
    ).not.toBeInTheDocument();
  });

  it("links to Writing once there's a post", async () => {
    renderWithRouter(Navigation, "/projects", { rootData: { hasPosts: true } });

    const link = await screen.findByRole("link", { name: "Writing" });
    expect(link).toHaveAttribute("href", "/writing");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the Writing link as the current page on /writing only", async () => {
    renderWithRouter(Navigation, "/writing", { rootData: { hasPosts: true } });

    expect(
      await screen.findByRole("link", { name: "Writing" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("adds a backdrop once the header scrolls out of view", () => {
    type Report = (entries: Partial<IntersectionObserverEntry>[]) => void;
    let report: Report = () => {};
    const disconnect = vi.fn();
    // only the observer watching the <header> belongs to Navigation
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private callback: Report) {}
        observe(target: Element): void {
          if (target.tagName === "HEADER") {
            report = this.callback;
            this.disconnect = disconnect;
          }
        }
        unobserve(): void {}
        disconnect(): void {}
      },
    );

    const { container, unmount } = renderWithRouter(Navigation);
    const bar = container.querySelector("header > div");
    expect(bar).toHaveClass("border-transparent");

    act(() => report([{ isIntersecting: false }]));
    expect(bar).toHaveClass("backdrop-blur-sm");
    expect(bar).not.toHaveClass("border-transparent");

    act(() => report([{ isIntersecting: true }]));
    expect(bar).toHaveClass("border-transparent");

    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
