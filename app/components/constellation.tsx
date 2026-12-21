import React, { useEffect, useRef, type RefObject } from "react";
import { fontOf, scatterOverText, type InkPoints } from "../lib/glyphs";
import { createSkyRenderer } from "../lib/sky-renderer";
import {
  BURST_SECONDS,
  MAX_RIBBON_VERTICES,
  RIBBON_FLOATS,
  STARDUST_SECONDS,
  createDust,
  createMeteor,
  createStars,
  linkStars,
  starsFor,
  streakMeteor,
  type Meteor,
} from "../lib/starfield";

interface ConstellationProps {
  className?: string;
  /** Text for the opening burst to spell in stardust before it scatters. */
  stardust?: RefObject<HTMLElement | null>;
  /**
   * Called once, as the burst begins or as soon as it's clear there won't be
   * one. `spelled` says whether the burst is spelling out `stardust`.
   */
  onBurst?: (spelled: boolean) => void;
}

// stars are sub-pixel dots, so rendering past 2x density costs fill rate for nothing
const MAX_DPR = 2;
const SPOTLIGHT_SIZE = 728;
// how long the burst waits for the name's font before going ahead without stardust
const FONT_WAIT_MS = 400;
// with nothing moving but the drift and the twinkle, a frame every 30ms is
// plenty: every other one on a 60Hz screen
const CALM_FRAME_MS = 30;
// seconds: far enough past the burst that everything has landed
const LANDED = 1e4;
// seconds for each eased value to close most of the gap to its target
const PULL_EASE = 0.2;
const STRENGTH_EASE = 0.25;
const PARALLAX_EASE = 0.42;

/**
 * Interactive night sky: stars burst out from one point on load, drift with
 * depth-based parallax, lean toward the cursor and link into a constellation
 * around it. Given `stardust`, the burst first spells that text out. Draws a
 * single still frame when the user prefers reduced motion.
 */
export default function Constellation({
  className = "",
  stardust,
  onBurst,
}: ConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const onBurstRef = useRef(onBurst);
  useEffect(() => {
    onBurstRef.current = onBurst;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl =
      canvas?.getContext("webgl", {
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      }) ?? null;
    let renderer = gl && createSkyRenderer(gl);
    if (!canvas || !gl || !renderer) {
      onBurstRef.current?.(false);
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let still = motionQuery.matches;
    const view = { width: 0, height: 0 };
    let pixelRatio = 1;
    const origin = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    let pointerOver = false;
    // the cursor's effects ease toward the pointer so they glide instead of snapping
    const pull = { x: 0, y: 0, strength: 0 };
    const parallax = { x: 0, y: 0 };
    const ribbons = new Float32Array(MAX_RIBBON_VERTICES * RIBBON_FLOATS);
    let stars: Float32Array = new Float32Array(0);
    let hasDust = false;
    let meteor: Meteor | null = null;
    let nextMeteorAt = 3.5;
    const mountedAt = performance.now();
    // null until the burst begins
    let burstAt: number | null = null;
    let lastFrameAt = 0;
    let drawnAt = 0;
    let frameId = 0;
    let fontTimer = 0;
    let unmounted = false;

    const resize = () => {
      view.width = canvas.clientWidth;
      view.height = canvas.clientHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(view.width * pixelRatio);
      canvas.height = Math.round(view.height * pixelRatio);
      renderer?.resize(view, pixelRatio);
    };

    const clearDust = () => {
      renderer?.setDust(null);
      hasDust = false;
    };

    const draw = (now: number) => {
      const time = still ? 0 : (now - mountedAt) / 1000;
      const starCount = starsFor(view);
      let ribbonVertices = 0;
      if (!still) {
        ribbonVertices = linkStars(
          stars,
          starCount,
          time,
          view,
          parallax,
          pull,
          pointer,
          ribbons,
        );
        if (meteor) {
          const streaked = streakMeteor(
            meteor,
            time,
            view,
            ribbons,
            ribbonVertices,
          );
          if (streaked < 0) meteor = null;
          else ribbonVertices = streaked;
        }
      }
      renderer?.draw({
        time,
        sinceBurst:
          still || burstAt === null
            ? LANDED
            : Math.min(LANDED, (now - burstAt) / 1000),
        origin,
        parallax,
        pull,
        starCount,
        ribbons,
        ribbonVertices,
      });
    };

    const loop = (now: number) => {
      frameId = window.requestAnimationFrame(loop);
      if (burstAt === null) {
        // the burst starts on the first frame the page actually shows
        burstAt = now;
        onBurstRef.current?.(hasDust);
      }
      const elapsed = Math.min(0.1, (now - lastFrameAt) / 1000);
      lastFrameAt = now;
      const ease = (from: number, to: number, seconds: number) =>
        from + (to - from) * (1 - Math.exp(-elapsed / seconds));
      const halfWidth = view.width / 2;
      const halfHeight = view.height / 2;
      const leanX = pointerOver ? (pointer.x - halfWidth) / halfWidth : 0;
      const leanY = pointerOver ? (pointer.y - halfHeight) / halfHeight : 0;
      const sinceBurst = (now - burstAt) / 1000;
      // the cursor has nothing to pull or link until the stars have landed
      const strength = pointerOver && sinceBurst > BURST_SECONDS ? 1 : 0;
      const moving =
        Math.abs(pull.x - pointer.x) + Math.abs(pull.y - pointer.y) > 0.3 ||
        Math.abs(pull.strength - strength) > 0.002 ||
        Math.abs(parallax.x - leanX) + Math.abs(parallax.y - leanY) > 0.001;
      pull.x = ease(pull.x, pointer.x, PULL_EASE);
      pull.y = ease(pull.y, pointer.y, PULL_EASE);
      pull.strength = ease(pull.strength, strength, STRENGTH_EASE);
      parallax.x = ease(parallax.x, leanX, PARALLAX_EASE);
      parallax.y = ease(parallax.y, leanY, PARALLAX_EASE);

      const time = (now - mountedAt) / 1000;
      if (hasDust && sinceBurst > STARDUST_SECONDS) clearDust();
      if (!meteor && time > nextMeteorAt) {
        meteor = createMeteor(Math.random, view, time);
        nextMeteorAt = time + 4 + Math.random() * 6;
      }

      const calm = !moving && !meteor && sinceBurst > BURST_SECONDS;
      if (calm && now - drawnAt < CALM_FRAME_MS) return;
      drawnAt = now;
      draw(now);
    };

    const run = () => {
      // never two loops at once, whatever order the font and the context arrive in
      window.cancelAnimationFrame(frameId);
      if (still) draw(performance.now());
      else frameId = window.requestAnimationFrame(loop);
    };

    const start = (ink: InkPoints | null) => {
      if (unmounted) return;
      resize();
      const spelled = ink && stardust?.current?.getBoundingClientRect();
      origin.x = spelled ? spelled.left + spelled.width / 2 : view.width / 2;
      origin.y = spelled ? spelled.top + spelled.height / 2 : view.height / 2;
      stars = createStars(Math.random, {
        x: origin.x / view.width,
        y: origin.y / view.height,
      });
      renderer?.setStars(stars);
      if (ink) {
        // smaller motes where the name is small, so its strokes stay sharp
        const radius = Math.min(
          1,
          Math.max(0.45, 0.42 * Math.sqrt(ink.inkPerPoint)),
        );
        renderer?.setDust(
          createDust(Math.random, ink.points, view, origin, radius),
        );
        hasDust = true;
      }
      if (still) onBurstRef.current?.(false);
      run();
    };

    const onResize = () => {
      // the stardust was aimed at where the name used to be
      clearDust();
      resize();
      // sizing the canvas wipes it, so the next frame has to draw
      drawnAt = 0;
      if (still) draw(performance.now());
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      still = event.matches;
      window.cancelAnimationFrame(frameId);
      meteor = null;
      clearDust();
      // nothing left of the burst to replay
      burstAt = -Infinity;
      run();
    };

    const onPointerMove = (event: PointerEvent) => {
      // the canvas is pinned to the viewport's corner, so these are its own coordinates
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!pointerOver && pull.strength < 0.01) {
        pull.x = pointer.x;
        pull.y = pointer.y;
      }
      pointerOver = true;
      const spotlight = spotlightRef.current;
      if (spotlight) {
        const half = SPOTLIGHT_SIZE / 2;
        spotlight.style.transform = `translate(${pointer.x - half}px, ${pointer.y - half}px)`;
        spotlight.style.opacity = "1";
      }
    };

    const deactivateCursor = () => {
      pointerOver = false;
      if (spotlightRef.current) spotlightRef.current.style.opacity = "0";
    };

    // a mouse stays on the page after a click; touch and pen lift off it
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") deactivateCursor();
    };

    const onContextLost = (event: Event) => {
      // without this the browser never offers the context back
      event.preventDefault();
      window.cancelAnimationFrame(frameId);
      // a canvas with no context shows as a blank box over the page
      canvas.style.visibility = "hidden";
    };

    const onContextRestored = () => {
      renderer = createSkyRenderer(gl);
      hasDust = false;
      resize();
      renderer?.setStars(stars);
      canvas.style.visibility = "";
      run();
    };

    const text = stardust?.current;
    if (!text || still || !document.fonts) {
      start(null);
    } else if (document.fonts.check(fontOf(text))) {
      start(scatterOverText(text, Math.random));
    } else {
      // stardust aimed at the fallback font would miss the name once it swaps
      const tooLate = new Promise<boolean>((resolve) => {
        fontTimer = window.setTimeout(() => resolve(false), FONT_WAIT_MS);
      });
      const loaded = document.fonts.load(fontOf(text)).then(
        () => true,
        () => false,
      );
      void Promise.race([loaded, tooLate]).then((ready) =>
        start(ready ? scatterOverText(text, Math.random) : null),
      );
    }

    window.addEventListener("resize", onResize);
    motionQuery.addEventListener("change", onMotionChange);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    document.documentElement.addEventListener("pointerleave", deactivateCursor);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      unmounted = true;
      window.clearTimeout(fontTimer);
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      motionQuery.removeEventListener("change", onMotionChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener(
        "pointerleave",
        deactivateCursor,
      );
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      // The context itself has to survive: React's strict mode runs this
      // effect twice on the same canvas, and a lost context never comes back
      renderer?.dispose();
    };
  }, [stardust]);

  return (
    <div className={className} aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      <div
        ref={spotlightRef}
        className="absolute top-0 left-0 transition-opacity duration-700 opacity-0 pointer-events-none will-change-transform bg-radial-[closest-side] from-indigo-300/13 to-transparent"
        style={{ width: SPOTLIGHT_SIZE, height: SPOTLIGHT_SIZE }}
      />
    </div>
  );
}
