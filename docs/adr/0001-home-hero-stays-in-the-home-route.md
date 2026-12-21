# The home hero stays in the home route, driven by scoped GSAP selectors

The hero's markup and its intro both live in `app/routes/home.tsx`, and GSAP finds its targets through `data-*` selectors scoped by `useGSAP`, not through refs. A separate hero module was considered and rejected: it would have one caller and gain no locality, because markup and motion already share a file, and a forgotten `ref=` fails the same way a renamed selector does, so refs wouldn't remove the risk.

## Consequences

The joins between markup and motion are strings, so they are guarded instead. Only the elements an intro tween actually targets leave the CSS fallback, so a selector that matches nothing leaves its element on the plain fade-in rather than hidden for good. `app/routes/home.test.tsx` runs the intro with motion allowed and fails if GSAP can't find a target or if any hidden part of the hero isn't taken over by the intro. Revisit if the hero gets a second caller.

## The sky's part in the intro

The sky draws the first part of the intro. Its burst spells the name in stardust, and `home.tsx` holds its timeline until the sky says the burst has begun. The two meet in four places: the ref on the `h1` that tells the sky what to spell, the `onBurst` callback, the `mountains` prop that asks the sky for them, and the timings both import from `app/lib/starfield.ts`. That ref is the one exception to the rule above, because the sky is a separate component and can't use a selector scoped to the hero. If the sky never answers, the intro starts on its own after a second. `home.test.tsx` covers the ref, the prop, the wait and the fallback.

The sky also traces the mountains in, and times that itself from the burst with CSS animations. The mountains are the sky's markup, so tweening them from the hero's timeline would mean a second set of selectors reaching out of the hero. When there is no stardust to wait for, the hero skips ahead in its timeline and the mountains have to start that much sooner. Both take the amount from `headStart()` in `starfield.ts`. `sky.test.tsx` covers when the trace starts, and `e2e/home.spec.ts` that it ends with the mountains uncovered.
