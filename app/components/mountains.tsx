import React, { type CSSProperties, type ReactNode } from "react";
import { GLOW, LAYERS } from "../lib/denver";
import { PANORAMA, RIDGES, silhouette } from "../lib/mountains";

interface MountainsProps {
  /**
   * Seconds from now until the mountains trace themselves in. Until it is
   * known, they stay out of sight.
   */
  traceAt?: number;
  /**
   * Stay out of sight for as long as it takes to be given `traceAt`. Without
   * it they fade in by themselves after a while, which is what a prerendered
   * page needs in case its script never runs.
   */
  held?: boolean;
}

// Haze pools low, so each ridge is lighter at its foot than along its crest,
// and the dark crest of the ridge in front stands out against it. The
// heights are in the panorama's own units, so the haze lies level.
const PAINT = {
  far: { crest: "#0b0e20", crestAt: 38, foot: "#171c3a", footAt: 226 },
  mid: { crest: "#080a16", crestAt: 160, foot: "#11152b", footAt: 270 },
  near: { crest: "#030408", crestAt: 220, foot: "#000000", footAt: 300 },
};

const [far, mid, near] = RIDGES.map(silhouette);

// The trace, in the order it happens. Every delay counts from `--trace-at`,
// which is set on the mountains once the burst has begun. The class names are
// written out in full so Tailwind can find them.
const TRACE = "animate-mountains-trace [animation-delay:var(--trace-at)]";
const FILLS_IN = `trace-fill ${TRACE}`;
const LIGHT_RUNS = `trace-tip ${TRACE}`;
// the sunset comes up as a glow while they open: a mask's edge would show
// against the sky as a hard upright line
const GLOWS = "animate-dusk-rise [animation-delay:var(--trace-at)]";
// the city's first lights come on as the trace nears the sides, and each
// wave after them (a shape's own `--wave`) a third of a second later
const LIGHTS_COME_ON =
  "animate-city-lights [animation-delay:calc(var(--trace-at)+0.95s+var(--wave)*0.325s)]";

/** A ridge's fill. There is one sky to a page, so its id never meets a copy. */
function Haze({ name }: { name: keyof typeof PAINT }) {
  const { crest, crestAt, foot, footAt } = PAINT[name];
  return (
    <linearGradient
      id={`mountains-${name}`}
      gradientUnits="userSpaceOnUse"
      x1="0"
      x2="0"
      y1={crestAt}
      y2={footAt}
    >
      <stop stopColor={crest} />
      <stop offset="1" stopColor={foot} />
    </linearGradient>
  );
}

const VIEW_BOX = `0 0 ${PANORAMA.width} ${PANORAMA.height}`;

/**
 * A drawing in the panorama's own units, at its own proportions: cropped at
 * the sides on a narrow screen, and only ever stretched wider, on a screen
 * too wide for it.
 */
function Panorama({ children }: { children: ReactNode }) {
  return (
    <svg
      className="absolute bottom-0 left-1/2 h-full w-[max(100%,calc(var(--spacing-mountains)*8))] -translate-x-1/2"
      viewBox={VIEW_BOX}
      preserveAspectRatio="none"
    >
      {children}
    </svg>
  );
}

/**
 * The mountains along the foot of the sky, in front of the stars, with
 * downtown Denver at their feet and the last of the sunset behind them.
 * They wait out of sight for `traceAt`. Then a light runs out along the
 * peaks from the middle of the page, the mountains fill in behind it, and
 * the city's lights come on. With reduced motion it is all simply there.
 */
export default function Mountains({ traceAt, held }: MountainsProps) {
  const traced = traceAt !== undefined;
  const waiting = held ? "opacity-0 motion-reduce:opacity-100" : "intro-hidden";
  const filledIn = traced ? FILLS_IN : waiting;

  return (
    <div
      data-mountains
      // The sky is as tall as the large viewport, so on a phone its foot is
      // under the toolbar. This lifts the mountains onto the bottom of the
      // screen as it loads, without moving them when the toolbar slides away
      className="absolute inset-x-0 bottom-[calc(100lvh-100svh)] h-mountains"
      style={
        traced ? ({ "--trace-at": `${traceAt}s` } as CSSProperties) : undefined
      }
    >
      {/* the last of the sunset, from behind the mountains to well up the sky */}
      <div
        data-mountains-dusk
        className={`absolute inset-x-0 bottom-0 h-[78svh] motion-reduce:animate-none ${traced ? GLOWS : waiting}`}
      >
        {/* fainter on a screen so short that the hero's text lies over it */}
        <div className="size-full dusk [@media(max-height:500px)]:opacity-45" />
      </div>
      {/* the far ridge is apart from everything in front of it, so the light
          can run along the peaks behind the city's towers */}
      <div
        data-mountains-peaks
        className={`absolute inset-0 motion-reduce:animate-none ${filledIn}`}
      >
        <Panorama>
          <defs>
            <Haze name="far" />
          </defs>
          <path d={far} fill="url(#mountains-far)" />
        </Panorama>
      </div>
      {/* the light that traces the peaks: gone again once it has run off both sides */}
      {traced && (
        <div
          data-mountains-light
          className={`absolute inset-0 invisible motion-reduce:animate-none ${LIGHT_RUNS}`}
        >
          <Panorama>
            <path
              d={far}
              fill="none"
              stroke="rgb(165 180 252 / 0.22)"
              strokeWidth={6}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={far}
              fill="none"
              stroke="#eef2ff"
              strokeWidth={1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </Panorama>
        </div>
      )}
      <div
        data-mountains-foothills
        className={`absolute inset-0 motion-reduce:animate-none ${filledIn}`}
      >
        <Panorama>
          <defs>
            <Haze name="mid" />
          </defs>
          <path d={mid} fill="url(#mountains-mid)" />
        </Panorama>
        {/* downtown Denver, between the foothills and the rise in front, with
            the glow of its streets behind it. It keeps its own proportions
            on a screen wide enough to stretch the ridges */}
        <svg
          className="absolute bottom-0 left-1/2 h-full w-[calc(var(--spacing-mountains)*8)] -translate-x-1/2"
          viewBox={VIEW_BOX}
        >
          <defs>
            <radialGradient id="mountains-city-glow">
              <stop stopColor="#fbbf24" stopOpacity="0.16" />
              <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse {...GLOW} fill="url(#mountains-city-glow)" />
          <g data-city>
            {LAYERS.map(({ d, wave, ...paint }, index) => (
              <path
                key={index}
                d={d}
                fill="none"
                {...paint}
                style={
                  wave === undefined
                    ? undefined
                    : ({ "--wave": wave } as CSSProperties)
                }
                className={
                  traced && wave !== undefined
                    ? `motion-reduce:animate-none ${LIGHTS_COME_ON}`
                    : undefined
                }
              />
            ))}
          </g>
        </svg>
        <Panorama>
          <defs>
            <Haze name="near" />
          </defs>
          <path d={near} fill="url(#mountains-near)" />
        </Panorama>
      </div>
      {/* ground for when a phone's toolbar slides away and uncovers the sky's foot */}
      <div className="absolute inset-x-0 top-full h-[calc(100lvh-100svh)] bg-black" />
    </div>
  );
}
