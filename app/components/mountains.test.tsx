import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LAYERS } from "../lib/denver";
import Mountains from "./mountains";

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-mountains-${name}]`);

describe("Mountains", () => {
  it("draws three ridges with the city between the last two", () => {
    const { container } = render(<Mountains />);

    const peaks = part(container, "peaks");
    const foothills = part(container, "foothills");
    expect(peaks?.querySelectorAll("path")).toHaveLength(1);
    // the foothills, then the whole city in the order it is painted, then
    // the rise in front
    const drawn = Array.from(foothills?.querySelectorAll("path") ?? []);
    // the ridges stretch to fill a wide screen and the city never does
    expect(
      Array.from(foothills?.querySelectorAll("svg") ?? [], (svg) =>
        svg.getAttribute("preserveAspectRatio"),
      ),
    ).toEqual(["none", null, "none"]);
    expect(foothills?.querySelector("[data-city]")?.closest("svg")).toBe(
      foothills?.querySelectorAll("svg")[1],
    );
    const city = Array.from(
      foothills?.querySelectorAll("[data-city] path") ?? [],
    );
    expect(city.map((path) => path.getAttribute("d"))).toEqual(
      LAYERS.map(({ d }) => d),
    );
    expect(drawn.slice(1, -1)).toEqual(city);
    const fills = Array.from(
      container.querySelectorAll("path"),
      (path) => path.getAttribute("fill") ?? "",
    );
    expect(fills.filter((fill) => fill.startsWith("url(#mountains-"))).toEqual([
      "url(#mountains-far)",
      "url(#mountains-mid)",
      "url(#mountains-near)",
    ]);
    for (const name of ["far", "mid", "near"]) {
      expect(container.querySelector(`#mountains-${name}`)).not.toBeNull();
    }
  });

  it("stays out of sight until it knows when to trace itself in", () => {
    const { container } = render(<Mountains />);

    for (const name of ["dusk", "peaks", "foothills"]) {
      expect(part(container, name)).toHaveClass("intro-hidden");
    }
    expect(part(container, "light")).toBeNull();
    expect(
      container.querySelector("[class*='animate-city-lights']"),
    ).toBeNull();
  });

  it("waits for as long as it takes once it is held", () => {
    const { container } = render(<Mountains held />);

    for (const name of ["dusk", "peaks", "foothills"]) {
      // hidden with no fallback to show it, except where nothing will move
      expect(part(container, name)).toHaveClass(
        "opacity-0",
        "motion-reduce:opacity-100",
      );
      expect(part(container, name)).not.toHaveClass("intro-hidden");
    }
  });

  it("traces itself in from the moment it is given", () => {
    const { container } = render(<Mountains traceAt={1.25} />);

    const root = container.querySelector<HTMLElement>("[data-mountains]");
    expect(root?.style.getPropertyValue("--trace-at")).toBe("1.25s");
    // the sunset glows up as the ridges open, with no edge of its own
    expect(part(container, "dusk")).toHaveClass("animate-dusk-rise");
    expect(part(container, "dusk")).not.toHaveClass(
      "intro-hidden",
      "trace-fill",
    );
    for (const name of ["peaks", "foothills"]) {
      expect(part(container, name)).toHaveClass("animate-mountains-trace");
      expect(part(container, name)).not.toHaveClass("intro-hidden");
    }
    // the light follows the far ridge, and is out of sight when it isn't running
    const light = part(container, "light");
    expect(light).toHaveClass("invisible", "animate-mountains-trace");
    // the ridges fill in behind it, and it shows only at the tip
    expect(light).toHaveClass("trace-tip");
    expect(part(container, "peaks")).toHaveClass("trace-fill");
    const far = part(container, "peaks")?.querySelector("path");
    for (const stroke of light?.querySelectorAll("path") ?? []) {
      expect(stroke.getAttribute("d")).toBe(far?.getAttribute("d"));
      expect(stroke.getAttribute("fill")).toBe("none");
    }
    // everything in the city that lights up waits for its wave, and nothing else does
    const city = Array.from(container.querySelectorAll("[data-city] path"));
    expect(
      city.map((path) => path.classList.contains("animate-city-lights")),
    ).toEqual(LAYERS.map(({ wave }) => wave !== undefined));
    expect(
      city.map((path) => (path as SVGElement).style.getPropertyValue("--wave")),
    ).toEqual(LAYERS.map(({ wave }) => (wave === undefined ? "" : `${wave}`)));
  });

  it("paints each shape in the city as it asks to be painted", () => {
    const { container } = render(<Mountains />);

    const city = Array.from(container.querySelectorAll("[data-city] path"));
    LAYERS.forEach(({ fill, stroke, strokeWidth, opacity }, index) => {
      expect(city[index].getAttribute("fill")).toBe(fill ?? "none");
      expect(city[index].getAttribute("stroke")).toBe(stroke ?? null);
      expect(city[index].getAttribute("stroke-width")).toBe(
        strokeWidth === undefined ? null : String(strokeWidth),
      );
      expect(city[index].getAttribute("opacity")).toBe(
        opacity === undefined ? null : String(opacity),
      );
    });
  });

  it("holds every part of the trace still for reduced motion", () => {
    const { container } = render(<Mountains traceAt={1.25} />);

    for (const animated of container.querySelectorAll("[class*='animate-']")) {
      expect(animated).toHaveClass("motion-reduce:animate-none");
    }
  });
});
