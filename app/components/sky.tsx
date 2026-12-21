import React, { useEffect, useState, type RefObject } from "react";
import Constellation from "./constellation";
import Mountains from "./mountains";
import { TRACE_AT } from "../lib/mountains";
import { headStart, MAX_SKY_WAIT } from "../lib/starfield";

interface SkyProps {
  className?: string;
  /** Text for the opening burst to spell in stardust before it scatters. */
  stardust?: RefObject<HTMLElement | null>;
  /** Called once as the burst begins; see Constellation. */
  onBurst?: (spelled: boolean) => void;
  /**
   * Stand the mountains along the foot of the sky, traced in once the burst
   * has begun. For a page that opens on the sky: under a page of text, the
   * city's lit windows would make it harder to read.
   */
  mountains?: boolean;
}

/**
 * Shared page background: slow-drifting nebula glows behind the interactive
 * constellation, with the mountains in front of it where a page asks for
 * them. Pinned to the viewport, so on a long page the content scrolls over a
 * sky that stays put and is never bigger than the screen.
 */
export default function Sky({
  className = "",
  stardust,
  onBurst,
  mountains = false,
}: SkyProps) {
  // seconds until the mountains' trace begins, known once the burst has.
  // The first to ask sets it: a burst that comes after the sky was given up
  // on mustn't trace the mountains a second time
  const [traceAt, setTraceAt] = useState<number>();
  const trace = (spelled: boolean) =>
    setTraceAt((at) => at ?? TRACE_AT - headStart(spelled));
  // Until the page is running, the prerendered mountains fade in by
  // themselves after a while. From here on the sky holds them for its burst
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!mountains) return;
    setHeld(true);
    // A sky that never answers mustn't leave the mountains hidden. Waiting
    // for a frame as well keeps a tab opened in the background, where the
    // sky can't draw yet, from tracing them before anyone is looking
    let frame = 0;
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(() => trace(false));
    }, MAX_SKY_WAIT * 1000);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [mountains]);

  return (
    <div
      aria-hidden="true"
      // the large viewport height, so a phone's toolbar sliding away doesn't resize the sky
      className={`fixed inset-x-0 top-0 h-lvh overflow-hidden pointer-events-none -z-10 ${className}`}
    >
      {/* each glow's box reaches 300px past the bright core that the percentages place */}
      <div className="absolute inset-0 animate-fade-in-fast">
        <div className="absolute left-[calc(18%-300px)] top-[calc(22%-300px)] size-[1208px] text-indigo-500/20 nebula animate-nebula motion-reduce:animate-none" />
        <div className="absolute right-[calc(12%-300px)] bottom-[calc(8%-300px)] size-[1112px] text-fuchsia-500/10 nebula animate-nebula motion-reduce:animate-none [animation-delay:-11s]" />
      </div>
      <Constellation
        className="absolute inset-0"
        stardust={stardust}
        onBurst={(spelled) => {
          if (mountains) trace(spelled);
          onBurst?.(spelled);
        }}
      />
      {mountains && <Mountains traceAt={traceAt} held={held} />}
    </div>
  );
}
