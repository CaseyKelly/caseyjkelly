import type { Random } from "./starfield";

// the mask is drawn at twice the text's size so points land on thin strokes
const SCALE = 2;
// descenders and overhangs spill past the element's box by a fraction of its height
const SPILL = 0.35;
// ink per mote, in square pixels, and the range that keeps a name both
// legible when it is small and light to draw when it is large
const INK_PER_POINT = 6;
const MIN_POINTS = 1400;
const MAX_POINTS = 4500;

export interface InkPoints {
  /** x,y pairs in viewport pixels, each on the text's ink */
  points: Float32Array;
  /** square pixels of ink each point stands for */
  inkPerPoint: number;
}

/** The CSS `font` shorthand an element's text is set in. */
export function fontOf(element: Element): string {
  const style = getComputedStyle(element);
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}

/** Which pixels of an RGBA image are more ink than not, by index. */
export function inkedPixels(rgba: Uint8ClampedArray): number[] {
  const inked: number[] = [];
  for (let pixel = 0; pixel * 4 < rgba.length; pixel++) {
    if (rgba[pixel * 4 + 3] > 127) inked.push(pixel);
  }
  return inked;
}

/**
 * Picks `count` spots on the `inked` pixels of an image `width` pixels wide,
 * as x,y pairs in the image's own pixels. Empty when nothing is inked.
 */
export function scatterOverInk(
  inked: number[],
  width: number,
  count: number,
  random: Random,
): Float32Array {
  const points = new Float32Array(inked.length ? count * 2 : 0);
  for (let i = 0; i < points.length; i += 2) {
    const pixel = inked[Math.floor(random() * inked.length)];
    // anywhere inside the pixel, so the points don't sit on a grid
    points[i] = (pixel % width) + random();
    points[i + 1] = Math.floor(pixel / width) + random();
  }
  return points;
}

/**
 * Scatters points over the ink of an element's text, exactly where the
 * browser has laid each character out, so the sky can spell it in stardust.
 * Null when the text can't be drawn or has no ink.
 */
export function scatterOverText(
  element: HTMLElement,
  random: Random,
): InkPoints | null {
  const bounds = element.getBoundingClientRect();
  const spill = bounds.height * SPILL;
  const left = bounds.left - spill;
  const top = bounds.top - spill;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((bounds.width + spill * 2) * SCALE);
  canvas.height = Math.ceil((bounds.height + spill * 2) * SCALE);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) return null;

  ctx.setTransform(SCALE, 0, 0, SCALE, -left * SCALE, -top * SCALE);
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent) continue;
    ctx.font = fontOf(parent);
    const text = node.textContent ?? "";
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getBoundingClientRect();
      const metrics = ctx.measureText(text[i]);
      const ascent = metrics.fontBoundingBoxAscent;
      // a character's box is the font's full height, with the baseline its
      // ascent below the top
      const baseline =
        box.top +
        (box.height * ascent) / (ascent + metrics.fontBoundingBoxDescent);
      ctx.fillText(text[i], box.left, baseline);
    }
  }

  const inked = inkedPixels(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
  );
  if (inked.length === 0) return null;
  const ink = inked.length / (SCALE * SCALE);
  const count = Math.round(
    Math.min(MAX_POINTS, Math.max(MIN_POINTS, ink / INK_PER_POINT)),
  );
  const points = scatterOverInk(inked, canvas.width, count, random);
  for (let i = 0; i < points.length; i += 2) {
    points[i] = points[i] / SCALE + left;
    points[i + 1] = points[i + 1] / SCALE + top;
  }
  return { points, inkPerPoint: ink / count };
}
