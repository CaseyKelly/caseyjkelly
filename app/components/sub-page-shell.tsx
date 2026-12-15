import type { ReactNode } from "react";
import { Navigation } from "./nav";
import Sky from "./sky";

interface SubPageShellProps {
  /** The page's one `h1`. */
  heading: string;
  children: ReactNode;
}

/**
 * The look Projects and Contact share, and the 404 and error pages borrow:
 * the dimmed sky, the arrow back home, and a heading that fades up into place
 * (or just appears, for reduced motion), with the content centred below it.
 */
export function SubPageShell({ heading, children }: SubPageShellProps) {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-linear-to-tl from-black via-zinc-600/20 to-black">
      <Sky className="opacity-70" />
      <Navigation />
      <div className="container flex flex-col items-center justify-center min-h-dvh px-4 py-20 mx-auto">
        <h1 className="mb-10 text-3xl text-center text-white opacity-0 font-display sm:text-4xl md:mb-14 animate-fade-up motion-reduce:animate-none motion-reduce:opacity-100">
          {heading}
        </h1>
        {children}
      </div>
    </main>
  );
}
