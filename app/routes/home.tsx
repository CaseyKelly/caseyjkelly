import { Link } from "react-router";
import React, { Fragment, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { useGSAP } from "@gsap/react";
import Sky from "../components/sky";
import {
  NAME_FORMS_AT,
  RELEASE_SECONDS,
  STARDUST_SECONDS,
  headStart,
  MAX_SKY_WAIT,
} from "../lib/starfield";
import { WRITING_PATH } from "../lib/posts";
import { profile } from "../lib/profile";
import { PERSON_ID, SITE_NAME, SITE_URL, personJsonLd, seo } from "../lib/seo";
import { useHasPosts } from "../lib/use-has-posts";

gsap.registerPlugin(useGSAP, ScrambleTextPlugin);

const { github, linkedin } = profile.accounts;

interface NavItem {
  name: string;
  href: string;
  target?: string;
  reloadDocument?: boolean;
  prefetch?: "render";
}

const writing: NavItem = {
  name: "Writing",
  href: WRITING_PATH,
  prefetch: "render",
};

const navigation: NavItem[] = [
  { name: "Projects", href: "/projects", prefetch: "render" },
  {
    name: "Resume",
    href: "/CaseyKellyAjbaniResume.pdf",
    target: "_blank",
    // a file, not a route: load it with a normal browser request
    reloadDocument: true,
  },
  { name: github.name, href: github.url, target: "_blank" },
  { name: linkedin.name, href: linkedin.url, target: "_blank" },
  { name: "Contact", href: "/contact", prefetch: "render" },
];

const name = profile.name.toLowerCase();
// the name is set like a poster's headline, a line to each name
const lines = name.split(" ");
// where a line may still break, for a visitor whose own letter spacing makes it
// wider than the screen: at the start of a word, so after a hyphen
const BREAKS = /\b(?!-)/;
// how far the name's last letter warms toward the sunset's colour, in percent
const MAX_WARMTH = 60;
// seconds between the name's middle letters showing and its furthest
const NAME_SPREAD = 0.27;

/** How far a letter is from the middle of the name: 0 at the middle, 1 at a corner. */
function fromMiddle(char: HTMLElement): number {
  const heading = char.offsetParent as HTMLElement | null;
  // nothing is laid out, as in a test, so nothing is further than anything else
  if (!heading?.offsetWidth || !heading.offsetHeight) return 0;
  const across =
    (char.offsetLeft + char.offsetWidth / 2) / heading.offsetWidth - 0.5;
  const down =
    (char.offsetTop + char.offsetHeight / 2) / heading.offsetHeight - 0.5;
  return Math.hypot(across, down) / Math.SQRT1_2;
}

// cycled through by the terminal-style tagline under the name
const specialties = [
  "accessible interfaces",
  "reliable backend services",
  "design systems",
  "secure payment flows",
  "features end to end",
  "cloud infrastructure as code",
  "delightful micro-interactions",
  "fast, resilient frontends",
];
const SCRAMBLE_CHARS = "01/{}[]=+*#$";

// how far the name tilts toward the cursor, in degrees
const MAX_TILT = 9;
// letters within this many pixels of the cursor lift toward it
const LIFT_RADIUS = 240;
const MAX_LIFT = 18;
// share of the cursor's offset that a nav link follows
const MAGNET_STRENGTH = 0.35;

const title = "Casey Kelly-Ajbani | Senior Software Engineer in Denver";
const HOME_URL = `${SITE_URL}/`;
const WEBSITE_ID = `${HOME_URL}#website`;

// Linked data for search engines: the site's name (shown in results instead
// of the domain), this page as Casey's profile page, and Casey as a Person
// tied to their accounts elsewhere
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: HOME_URL,
      name: SITE_NAME,
      alternateName: "caseyjkelly.com",
      publisher: { "@id": PERSON_ID },
    },
    {
      "@type": "ProfilePage",
      url: HOME_URL,
      name: title,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": PERSON_ID },
    },
    personJsonLd,
  ],
};

export const meta = () => [
  ...seo({ title, path: "/" }),
  { "script:ld+json": structuredData },
];

export default function Home() {
  const scope = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const startIntro = useRef<(spelled: boolean) => void>(null);
  // Writing sits next to Projects once there's a post to read
  const navItems = useHasPosts()
    ? [navigation[0], writing, ...navigation.slice(1)]
    : navigation;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // the stardust is flat, so the name holds still until the last of it lets go
      let stardustGone = false;

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const chars = gsap.utils.toArray<HTMLElement>("[data-char]");
        const place = gsap.utils.toArray<HTMLElement>("[data-place]");
        const tagline = gsap.utils.toArray<HTMLElement>("[data-tagline]");
        const specialty = gsap.utils.toArray<HTMLElement>("[data-specialty]");
        const navElements = gsap.utils.toArray<HTMLElement>("[data-nav-item]");
        const summary = gsap.utils.toArray<HTMLElement>("[data-summary]");
        // hand over from the CSS fallback only what the intro reveals, so an
        // element whose selector matches nothing still fades in on its own
        gsap.set([...chars, ...place, ...tagline, ...navElements, ...summary], {
          animation: "none",
        });

        // The sky's burst spells the name in stardust first, so the intro
        // waits for it, then lets the letters resolve where the stardust
        // has gathered, from the middle outward as it arrived
        const intro = gsap.timeline({
          paused: true,
          defaults: { ease: "expo.out" },
        });
        intro
          .fromTo(
            chars,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.7,
              ease: "power2.out",
              stagger: (_index: number, char: HTMLElement) =>
                fromMiddle(char) * NAME_SPREAD,
            },
            NAME_FORMS_AT,
          )
          .call(
            () => {
              stardustGone = true;
            },
            undefined,
            STARDUST_SECONDS - RELEASE_SECONDS,
          )
          .fromTo(
            tagline,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.8 },
            NAME_FORMS_AT + 0.5,
          )
          .fromTo(
            specialty,
            { scrambleText: { text: "" } },
            {
              scrambleText: {
                text: specialties[0],
                chars: SCRAMBLE_CHARS,
                speed: 0.5,
              },
              duration: 1.2,
              ease: "none",
            },
            NAME_FORMS_AT + 0.6,
          )
          .fromTo(
            [...place, ...navElements],
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.9, stagger: 0.07 },
            NAME_FORMS_AT + 0.65,
          )
          .fromTo(
            summary,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 1 },
            NAME_FORMS_AT + 0.9,
          );

        // with no stardust to watch, skip the wait for it
        startIntro.current = (spelled) => {
          if (intro.paused()) intro.play(headStart(spelled));
        };
        // a sky that never answers mustn't leave the hero hidden
        gsap.delayedCall(MAX_SKY_WAIT, () => startIntro.current?.(false));

        // then keep decoding one specialty into the next
        const cycle = gsap.timeline({ repeat: -1, paused: true });
        intro.eventCallback("onComplete", () => {
          cycle.play();
        });
        [...specialties.slice(1), specialties[0]].forEach((text) => {
          cycle.to(specialty, {
            scrambleText: { text, chars: SCRAMBLE_CHARS, speed: 0.5 },
            duration: 1.1,
            delay: 2.6,
            ease: "none",
          });
        });
      });

      // pointer effects only make sense with a mouse or trackpad
      mm.add(
        "(prefers-reduced-motion: no-preference) and (pointer: fine)",
        () => {
          const heading = scope.current?.querySelector<HTMLElement>("h1");
          if (!heading) return;
          const chars = gsap.utils.toArray<HTMLElement>("[data-char]");

          const tiltX = gsap.quickTo(heading, "rotationX", {
            duration: 0.8,
            ease: "power3",
          });
          const tiltY = gsap.quickTo(heading, "rotationY", {
            duration: 0.8,
            ease: "power3",
          });
          const lifts = chars.map((char) => ({
            y: gsap.quickTo(char, "y", { duration: 0.5, ease: "power3" }),
            scale: gsap.quickTo(char, "scale", {
              duration: 0.5,
              ease: "power3",
            }),
          }));

          const onPointerMove = (event: PointerEvent) => {
            if (!stardustGone) return;
            const { innerWidth: w, innerHeight: h } = window;
            tiltY(((event.clientX - w / 2) / (w / 2)) * MAX_TILT);
            tiltX(((h / 2 - event.clientY) / (h / 2)) * MAX_TILT);

            chars.forEach((char, i) => {
              // where the tilt has put the letter, less its own lift, so the
              // lift can't feed back on itself
              const box = char.getBoundingClientRect();
              const lifted = Number(gsap.getProperty(char, "y"));
              const centerX = box.left + box.width / 2;
              const centerY = box.top + box.height / 2 - lifted;
              const distance = Math.hypot(
                event.clientX - centerX,
                event.clientY - centerY,
              );
              const pull = Math.max(0, 1 - distance / LIFT_RADIUS) ** 2;
              lifts[i].y(-pull * MAX_LIFT);
              lifts[i].scale(1 + pull * 0.12);
            });
          };

          const settle = () => {
            tiltX(0);
            tiltY(0);
            lifts.forEach((lift) => {
              lift.y(0);
              lift.scale(1);
            });
          };

          // nav links lean toward the cursor and spring back when it leaves
          const magnets = gsap.utils
            .toArray<HTMLElement>("[data-magnetic]")
            .map((link) => {
              const onMove = (event: PointerEvent) => {
                const box = link.getBoundingClientRect();
                gsap.to(link, {
                  x:
                    (event.clientX - box.left - box.width / 2) *
                    MAGNET_STRENGTH,
                  y:
                    (event.clientY - box.top - box.height / 2) *
                    MAGNET_STRENGTH,
                  duration: 0.4,
                  ease: "power3",
                  overwrite: "auto",
                });
              };
              const onLeave = () => {
                gsap.to(link, {
                  x: 0,
                  y: 0,
                  duration: 0.9,
                  ease: "elastic.out(1, 0.35)",
                  overwrite: "auto",
                });
              };
              link.addEventListener("pointermove", onMove);
              link.addEventListener("pointerleave", onLeave);
              return { link, onMove, onLeave };
            });

          window.addEventListener("pointermove", onPointerMove);
          document.documentElement.addEventListener("pointerleave", settle);

          return () => {
            window.removeEventListener("pointermove", onPointerMove);
            document.documentElement.removeEventListener(
              "pointerleave",
              settle,
            );
            magnets.forEach(({ link, onMove, onLeave }) => {
              link.removeEventListener("pointermove", onMove);
              link.removeEventListener("pointerleave", onLeave);
              // tweens started by the handlers aren't tracked by this context,
              // so stop them and put the link back ourselves
              gsap.killTweensOf(link);
              gsap.set(link, { clearProps: "transform" });
            });
          };
        },
      );

      return () => mm.revert();
    },
    { scope },
  );

  return (
    // min-h + w-full rather than h-screen/w-screen: 100vw includes the
    // scrollbar width and 100vh ignores mobile browser toolbars, and both
    // cause stray scrollbars. The padding at the foot is the mountains'
    // height, so on a short screen the hero scrolls clear of them
    <main
      ref={scope}
      className="relative isolate flex flex-col w-full min-h-dvh overflow-hidden px-[6vw] pb-mountains bg-linear-to-tl from-black via-zinc-600/20 to-black"
    >
      <header className="relative z-10 flex items-center justify-between gap-6 pt-6">
        {/* where Denver is, the way a poster would print it */}
        <p
          aria-hidden="true"
          data-place
          className="hidden font-mono text-xs tracking-wide md:block intro-hidden text-zinc-400"
        >
          39.74° N, 104.99° W
        </p>
        <nav aria-label="Primary">
          {/* the negative margin lines the links' text up with the page's edge */}
          <ul className="flex flex-wrap items-center -mx-2 gap-y-1 sm:-mx-3 sm:gap-x-1 md:gap-x-3">
            {navItems.map((item) => (
              <li key={item.href} data-nav-item className="intro-hidden">
                <Link
                  to={item.href}
                  target={item.target}
                  reloadDocument={item.reloadDocument}
                  prefetch={item.prefetch}
                  data-magnetic
                  className="block px-2 py-2 text-[0.8125rem] max-[359px]:px-1.5 max-[359px]:text-xs font-medium sm:px-3 sm:text-sm transition-colors duration-300 rounded-md text-zinc-200 hover:text-white focus-visible:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <Sky
        stardust={headingRef}
        mountains
        onBurst={(spelled) => startIntro.current?.(spelled)}
      />
      {/* No wider than the name, so the burst starts from the name's middle
          and the tilt turns about it, and no taller than the screen can spare
          above the mountains. The perspective is in the name's own size, so
          it tilts by the same amount on every screen */}
      <div className="relative z-10 w-fit mt-[6svh] perspective-[5em] font-display text-[min(16vw,20svh)] md:text-[min(12.4vw,20svh)]">
        {/* The band of light that sweeps across the name once it has landed
            is an ::after that draws data-shine, not a child element, so the
            heading's text (what search engines index) is the name once. It
            breaks where the name does, so the two line up, with a hair of
            width to spare so that rounding can't break it sooner */}
        <h1
          ref={headingRef}
          aria-label={name}
          data-shine={lines.join("\n")}
          className="relative transform-3d [font-kerning:none] leading-[0.96] tracking-tight text-white text-shadow-[0_0_60px_--alpha(var(--color-orange-300)/25%)] cursor-default after:content-[attr(data-shine)] after:whitespace-pre-line after:absolute after:top-0 after:left-0 after:-right-[0.25px] after:-bottom-[0.2em] after:text-transparent after:bg-clip-text after:bg-size-[250%_100%] after:bg-no-repeat after:bg-[linear-gradient(110deg,transparent_40%,--alpha(var(--color-orange-300)/95%)_50%,transparent_60%)] after:animate-shine motion-reduce:after:hidden after:text-shadow-none"
        >
          {lines.map((line, row) => (
            <Fragment key={line}>
              {/* a space the layout drops, so the heading's text still reads
                  as two words */}
              {row > 0 && " "}
              <span className="block">
                {line.split(BREAKS).map((part, index, parts) => {
                  // letters in the line ahead of this part
                  const ahead = parts.slice(0, index).join("").length;
                  return (
                    <span key={part} className="whitespace-nowrap">
                      {Array.from(part, (char, position) => (
                        <span
                          key={position}
                          aria-hidden="true"
                          data-char
                          className="inline-block intro-hidden text-[color-mix(in_oklab,white,var(--color-orange-300)_var(--warmth,0%))]"
                          // the last line warms toward the sunset as it runs right
                          style={
                            row === lines.length - 1
                              ? ({
                                  "--warmth": `${Math.round(((ahead + position) / (line.length - 1)) * MAX_WARMTH)}%`,
                                } as CSSProperties)
                              : undefined
                          }
                        >
                          {char}
                        </span>
                      ))}
                    </span>
                  );
                })}
              </span>
            </Fragment>
          ))}
        </h1>
      </div>
      <div className="relative z-10 flex flex-col gap-6 mt-[min(2rem,5svh)] lg:flex-row lg:items-start lg:justify-between md:mt-[min(3.5rem,5svh)]">
        <p
          aria-hidden="true"
          data-tagline
          className="font-mono text-xs tracking-wide sm:text-sm intro-hidden text-zinc-300"
        >
          <span className="text-orange-300">~/denver</span>
          <span className="text-zinc-500"> $ </span>
          building{" "}
          {/* on its own line on a phone, where the longer specialties would
              wrap and push the hero summary down each time one came round */}
          <span className="max-sm:block">
            <span data-specialty className="text-white">
              {specialties[0]}
            </span>
            <span className="ml-0.5 text-orange-300 animate-blink motion-reduce:animate-none">
              ▍
            </span>
          </span>
        </p>
        <div data-summary className="intro-hidden">
          <p className="max-w-sm pl-4 text-pretty text-[0.9375rem] leading-relaxed border-l-2 border-orange-300 text-zinc-200">
            Senior software engineer in Denver, CO. 10+ years building
            accessible web products at healthcare, fintech, and{" "}
            <span className="whitespace-nowrap">e-commerce</span> startups.
          </p>
        </div>
      </div>
    </main>
  );
}
