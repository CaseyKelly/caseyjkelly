import React, { type RefObject } from "react";
import Constellation from "./constellation";

interface SkyProps {
  className?: string;
  /** Text for the opening burst to spell in stardust before it scatters. */
  stardust?: RefObject<HTMLElement | null>;
  /** Called once as the burst begins; see Constellation. */
  onBurst?: (spelled: boolean) => void;
}

/**
 * Shared page background: slow-drifting nebula glows behind the interactive
 * constellation. Pinned to the viewport, so on a long page the content
 * scrolls over a sky that stays put and is never bigger than the screen.
 */
export default function Sky({ className = "", stardust, onBurst }: SkyProps) {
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
        onBurst={onBurst}
      />
    </div>
  );
}
