import { act, render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type Constellation from "./constellation";
import { TRACE_AT } from "../lib/mountains";
import { MAX_SKY_WAIT } from "../lib/starfield";
import Sky from "./sky";

// the stars can't draw in jsdom; this stands in for them and keeps what the
// sky hands them, so a test can decide when the burst begins
let constellation: ComponentProps<typeof Constellation>;
vi.mock("./constellation", () => ({
  default: (props: ComponentProps<typeof Constellation>) => {
    constellation = props;
    return <div data-constellation />;
  },
}));

const mountains = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-mountains]");
const peaks = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-mountains-peaks]");

describe("Sky", () => {
  it("has no mountains unless the page asks for them", () => {
    const onBurst = vi.fn();
    const { container } = render(<Sky onBurst={onBurst} />);
    expect(mountains(container)).toBeNull();

    act(() => constellation.onBurst?.(true));

    expect(onBurst).toHaveBeenCalledExactlyOnceWith(true);
    expect(mountains(container)).toBeNull();
  });

  describe("asked for its mountains", () => {
    it("stands them in front of the stars", () => {
      const { container } = render(<Sky mountains />);

      // later in the page is nearer the eye
      expect(
        Array.from(
          container.querySelectorAll("[data-constellation], [data-mountains]"),
        ),
      ).toEqual([
        container.querySelector("[data-constellation]"),
        mountains(container),
      ]);
    });

    it("holds them out of sight until the burst", () => {
      const { container } = render(<Sky mountains />);

      // the page is running, so nothing shows them before the sky does
      expect(peaks(container)).toHaveClass("opacity-0");
      expect(peaks(container)).not.toHaveClass("intro-hidden");
    });

    describe("when the sky is late", () => {
      afterEach(() => vi.useRealTimers());

      it("traces them without it, and only once", () => {
        vi.useFakeTimers();
        const { container } = render(<Sky mountains />);

        act(() => vi.advanceTimersByTime(MAX_SKY_WAIT * 1000 + 100));

        expect(peaks(container)).toHaveClass("animate-mountains-trace");
        const traceAt =
          mountains(container)?.style.getPropertyValue("--trace-at");

        // the burst turns up after all
        act(() => constellation.onBurst?.(true));

        expect(mountains(container)?.style.getPropertyValue("--trace-at")).toBe(
          traceAt,
        );
      });
    });

    it("traces them once the stardust has spelled the name", () => {
      const onBurst = vi.fn();
      const { container } = render(<Sky mountains onBurst={onBurst} />);

      act(() => constellation.onBurst?.(true));

      expect(onBurst).toHaveBeenCalledExactlyOnceWith(true);
      expect(peaks(container)).toHaveClass("animate-mountains-trace");
      expect(mountains(container)?.style.getPropertyValue("--trace-at")).toBe(
        `${TRACE_AT}s`,
      );
    });

    it("traces them sooner when there was no stardust to wait for", () => {
      const { container } = render(<Sky mountains />);

      act(() => constellation.onBurst?.(false));

      const traceAt = parseFloat(
        mountains(container)?.style.getPropertyValue("--trace-at") ?? "",
      );
      expect(traceAt).toBeGreaterThan(0);
      expect(traceAt).toBeLessThan(TRACE_AT);
    });
  });
});
