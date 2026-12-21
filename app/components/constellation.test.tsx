import React, { StrictMode, createRef } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scatterOverText } from "../lib/glyphs";
import { STARDUST_SECONDS } from "../lib/starfield";
import Constellation from "./constellation";

vi.mock("../lib/glyphs", () => ({
  fontOf: () => "600 96px Cal Sans",
  scatterOverText: vi.fn(),
}));

const POINTS = 0;
const TRIANGLES = 4;

// Stands in for a WebGL context: every method is a spy, made on first use
function createGl() {
  const spies = new Map<string, ReturnType<typeof vi.fn>>();
  const fixed: Record<string, unknown> = { POINTS, TRIANGLES };
  const answers: Record<string, () => unknown> = {
    getProgramParameter: () => true,
    getParameter: () => new Float32Array([1, 64]),
  };
  const gl = new Proxy(fixed, {
    get(_, name: string) {
      if (name in fixed) return fixed[name];
      if (!spies.has(name))
        spies.set(name, vi.fn(answers[name] ?? (() => ({}))));
      return spies.get(name);
    },
  }) as unknown as WebGLRenderingContext;
  const calls = (name: string) => spies.get(name)?.mock.calls ?? [];
  return {
    gl,
    calls,
    drawn: (mode: number) =>
      calls("drawArrays").filter(([drawnMode]) => drawnMode === mode).length,
  };
}

let webgl: ReturnType<typeof createGl>;
let frames: FrameRequestCallback[];
let reducedMotion: boolean;
let motionListener: ((event: MediaQueryListEvent) => void) | undefined;
let mountedAt: number;

/** Runs the frames that are waiting, as if at `ms` after the sky mounted. */
const frame = (ms: number) =>
  act(() => {
    const due = frames;
    frames = [];
    due.forEach((callback) => callback(mountedAt + ms));
  });

const mount = (props: React.ComponentProps<typeof Constellation> = {}) => {
  mountedAt = performance.now();
  return render(<Constellation {...props} />);
};

const pointer = (type: string, init: PointerEventInit = {}) =>
  act(() => {
    const target = type === "pointerleave" ? document.documentElement : window;
    target.dispatchEvent(new MouseEvent(type, init) as PointerEvent);
  });

beforeEach(() => {
  webgl = createGl();
  frames = [];
  reducedMotion = false;
  motionListener = undefined;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => webgl.gl as never,
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
    frames = [];
  });
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: reducedMotion,
        media: query,
        addEventListener: (_: string, listener: typeof motionListener) => {
          motionListener = listener;
        },
        removeEventListener: () => {
          motionListener = undefined;
        },
      }) as unknown as MediaQueryList,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(document, "fonts");
});

describe("Constellation", () => {
  it("is hidden from assistive tech", () => {
    const { container } = mount();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("sizes the canvas to the space it has, capped at 2x pixel density", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const { container } = mount();
    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(1200);
  });

  it("bursts on the first frame and keeps drawing", () => {
    const onBurst = vi.fn();
    mount({ onBurst });
    expect(onBurst).not.toHaveBeenCalled();

    frame(16);
    expect(onBurst).toHaveBeenCalledExactlyOnceWith(false);
    // 800x600 is 300 stars, drawn in one call
    expect(webgl.calls("drawArrays")).toEqual([[POINTS, 0, 300]]);

    frame(32);
    expect(webgl.drawn(POINTS)).toBe(2);
    expect(onBurst).toHaveBeenCalledOnce();
  });

  it("says there is no burst when WebGL isn't available", () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const onBurst = vi.fn();
    mount({ onBurst });
    expect(onBurst).toHaveBeenCalledExactlyOnceWith(false);
    expect(frames).toHaveLength(0);
  });

  describe("given text to spell", () => {
    const heading = createRef<HTMLElement>();
    const ink = {
      points: new Float32Array([400, 300, 420, 300]),
      inkPerPoint: 6,
    };
    const fonts = { check: vi.fn(), load: vi.fn() };

    beforeEach(() => {
      (heading as { current: HTMLElement }).current =
        document.createElement("h1");
      vi.mocked(scatterOverText).mockReturnValue(ink);
      Object.defineProperty(document, "fonts", {
        configurable: true,
        value: fonts,
      });
      fonts.check.mockReturnValue(true);
    });

    it("spells it in stardust, then clears the dust away", () => {
      const onBurst = vi.fn();
      mount({ stardust: heading, onBurst });
      frame(16);
      expect(onBurst).toHaveBeenCalledExactlyOnceWith(true);
      // the stars, then a mote for each point of ink
      expect(webgl.calls("drawArrays")).toEqual([
        [POINTS, 0, 300],
        [POINTS, 0, 2],
      ]);

      frame(16 + STARDUST_SECONDS * 1000 + 50);
      expect(webgl.calls("drawArrays").slice(2)).toEqual([[POINTS, 0, 300]]);
    });

    it("waits for the name's font before taking aim", async () => {
      fonts.check.mockReturnValue(false);
      fonts.load.mockResolvedValue([]);
      const onBurst = vi.fn();
      mount({ stardust: heading, onBurst });
      expect(frames).toHaveLength(0);

      await act(async () => {});
      frame(16);
      expect(onBurst).toHaveBeenCalledExactlyOnceWith(true);
    });

    it("bursts without stardust when the font is slow", async () => {
      vi.useFakeTimers();
      fonts.check.mockReturnValue(false);
      fonts.load.mockReturnValue(new Promise(() => {}));
      const onBurst = vi.fn();
      mount({ stardust: heading, onBurst });

      await act(() => vi.advanceTimersByTimeAsync(400));
      frame(16);
      expect(onBurst).toHaveBeenCalledExactlyOnceWith(false);
      expect(scatterOverText).not.toHaveBeenCalled();
    });

    it("drops the stardust if the window is resized under it", () => {
      mount({ stardust: heading });
      frame(16);
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      frame(32);
      expect(webgl.calls("drawArrays").slice(2)).toEqual([[POINTS, 0, 300]]);
    });

    it("skips the stardust under reduced motion", () => {
      reducedMotion = true;
      const onBurst = vi.fn();
      mount({ stardust: heading, onBurst });
      expect(onBurst).toHaveBeenCalledExactlyOnceWith(false);
      expect(scatterOverText).not.toHaveBeenCalled();
    });
  });

  it("links stars to the cursor once they have landed", () => {
    mount();
    frame(16);
    pointer("pointermove", { clientX: 400, clientY: 300 });
    frame(32);
    frame(48);
    // mid-burst the stars are still in flight, with nothing to draw a line to
    expect(webgl.drawn(TRIANGLES)).toBe(0);

    frame(3000);
    frame(3016);
    expect(webgl.drawn(TRIANGLES)).toBeGreaterThan(0);
  });

  it("draws once per frame when React runs its effect twice", () => {
    const onBurst = vi.fn();
    mountedAt = performance.now();
    render(
      <StrictMode>
        <Constellation onBurst={onBurst} />
      </StrictMode>,
    );
    frame(16);
    expect(webgl.calls("drawArrays")).toEqual([[POINTS, 0, 300]]);
    expect(onBurst).toHaveBeenCalledOnce();
    // losing the context in cleanup would leave the second run nothing to draw with
    expect(webgl.calls("getExtension")).toEqual([]);
  });

  it("launches a shooting star now and then", () => {
    mount();
    frame(16);
    frame(3600);
    expect(webgl.drawn(TRIANGLES)).toBe(1);
  });

  it("draws at half the rate once the sky is calm", () => {
    mount();
    frame(16);
    // a shooting star crosses and leaves
    frame(3600);
    frame(7600);
    const before = webgl.drawn(POINTS);

    frame(7610);
    expect(webgl.drawn(POINTS)).toBe(before);
    frame(7650);
    expect(webgl.drawn(POINTS)).toBe(before + 1);

    // and at full rate again as soon as the cursor moves
    pointer("pointermove", { clientX: 400, clientY: 300 });
    frame(7660);
    expect(webgl.drawn(POINTS)).toBe(before + 2);
  });

  it("redraws straight after a resize, which wipes the canvas", () => {
    mount();
    frame(16);
    frame(3600);
    frame(7600);
    const before = webgl.drawn(POINTS);

    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    // too soon after the last draw for a calm sky, were it not for the resize
    frame(7610);
    expect(webgl.drawn(POINTS)).toBe(before + 1);
  });

  it("draws a single still frame when the user prefers reduced motion", () => {
    reducedMotion = true;
    mount();
    expect(webgl.drawn(POINTS)).toBe(1);
    expect(frames).toHaveLength(0);
  });

  it("redraws the still frame when the window is resized", () => {
    reducedMotion = true;
    mount();
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(webgl.drawn(POINTS)).toBe(2);
  });

  it("follows live changes to the reduced-motion preference", () => {
    const onBurst = vi.fn();
    mount({ onBurst });
    frame(16);

    act(() => motionListener?.({ matches: true } as MediaQueryListEvent));
    expect(frames).toHaveLength(0);
    expect(webgl.drawn(POINTS)).toBe(2);

    act(() => motionListener?.({ matches: false } as MediaQueryListEvent));
    frame(5000);
    expect(webgl.drawn(POINTS)).toBe(3);
    // the burst is not replayed
    expect(onBurst).toHaveBeenCalledOnce();
  });

  it("shows the cursor spotlight while a pointer is over the page", () => {
    const { container } = mount();
    const spotlight = container.querySelector<HTMLElement>(
      "[aria-hidden] > div",
    )!;
    expect(spotlight).toHaveClass("opacity-0");

    pointer("pointermove", { clientX: 400, clientY: 300 });
    expect(spotlight.style.opacity).toBe("1");
    // centred on the pointer
    expect(spotlight.style.transform).toBe("translate(36px, -64px)");

    pointer("pointerleave");
    expect(spotlight.style.opacity).toBe("0");
  });

  it("keeps the spotlight after a mouse click but not after a touch", () => {
    const { container } = mount();
    const spotlight = container.querySelector<HTMLElement>(
      "[aria-hidden] > div",
    )!;
    const up = (pointerType: string) =>
      act(() => {
        const event = new MouseEvent("pointerup");
        Object.defineProperty(event, "pointerType", { value: pointerType });
        window.dispatchEvent(event);
      });

    pointer("pointermove", { clientX: 400, clientY: 300 });
    up("mouse");
    expect(spotlight.style.opacity).toBe("1");
    up("touch");
    expect(spotlight.style.opacity).toBe("0");
  });

  it("picks up again after the browser takes the WebGL context away", () => {
    const { container } = mount();
    const canvas = container.querySelector("canvas")!;
    frame(16);

    const lost = new Event("webglcontextlost", { cancelable: true });
    act(() => {
      canvas.dispatchEvent(lost);
    });
    // or the browser never offers the context back
    expect(lost.defaultPrevented).toBe(true);
    expect(frames).toHaveLength(0);
    expect(canvas.style.visibility).toBe("hidden");

    act(() => {
      canvas.dispatchEvent(new Event("webglcontextrestored"));
    });
    // both shader programs are built again
    expect(webgl.calls("createProgram")).toHaveLength(4);
    expect(canvas.style.visibility).toBe("");
    frame(5000);
    expect(webgl.drawn(POINTS)).toBe(2);
  });

  it("stops drawing and lets go of everything on unmount", () => {
    const removeWindowListener = vi.spyOn(window, "removeEventListener");
    const { unmount } = mount();
    frame(16);
    unmount();

    expect(frames).toHaveLength(0);
    expect(motionListener).toBeUndefined();
    expect(removeWindowListener.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(["resize", "pointermove", "pointerup"]),
    );
    // both shader programs are freed
    expect(webgl.calls("deleteProgram")).toHaveLength(2);
  });
});
