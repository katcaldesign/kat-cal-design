import { useEffect, useRef, useState, type CSSProperties } from "react";
import SourceMap, { type MapId } from "./source-map";

/*
  The source of truth map as a guided walk: the map pins in place while short
  steps scroll past, and each step lights up the part it's talking about.

  One dense diagram asks the reader to work it out alone. Splitting it into
  steps explains it the way you would standing at a whiteboard, one box at a
  time, while the whole map stays in view so nothing loses its context.

  ── Layout ────────────────────────────────────────────────────────────────────
  Wide (an 860px+ column): steps in a column on the left, map pinned on the
  right. Narrower: the map pins at the top and the steps slide up over its
  lower edge as cards. Both are the same markup, rearranged with container
  queries, so there's one list of steps and one map.

  ── Knowing which step you're on ──────────────────────────────────────────────
  An IntersectionObserver, the browser's "tell me when this crosses that
  line" tool, watches every step against an invisible line across the
  screen. Whichever step is on the line is the current one. That's the one
  bit of JavaScript here; the pinning is plain CSS (position: sticky).

  Before the first step reaches the line, nothing is current: the whole map
  shows, fully lit, as it builds.
*/

/*
  The steps. Copy is a first pass by Claude in Katie's voice: edit freely.
  `focus` lists what each step lights up.
*/
const STEPS: { label: string; text: string; focus: MapId[] }[] = [
  {
    label: "Rules",
    text: "AGENTS.md holds the rules every component follows. It governs the code directly, and it governs the skill that writes CRDs, so people and agents work to the same rules.",
    focus: ["agents", "crdSkill", "governsSkill", "governsCode", "code"],
  },
  {
    label: "Figma",
    text: "Figma holds how a component looks: its spacing, the visual spec and the tokens it’s bound to. Tokens sync from Figma into the code, and the components live in Ffern Foundations.",
    focus: ["figma", "tokens", "code", "livesIn", "foundations"],
  },
  {
    label: "Component Reference Document",
    text: "The CRD holds how a component behaves: its variants, props and states. It mirrors Figma and the code, and the CRD skill writes and updates it. It’s the one page a designer, an engineer or an agent reads to understand a component.",
    focus: ["crd", "crdSkill", "writes", "figma", "mirrorsFigma", "code", "mirrorsCode"],
  },
  {
    label: "Code",
    text: "The codebase holds the prop types and signatures. It shows up in Storybook, and it’s what actually renders.",
    focus: ["code", "codeStorybook", "storybook", "renders", "output"],
  },
  {
    label: "Where you look",
    text: "Storybook and Ffern Foundations are where you go to look. They show the sources but own nothing themselves, and they’re reviewed against each other.",
    focus: ["foundations", "storybook", "review", "livesIn", "docs", "codeStorybook"],
  },
  {
    label: "Copy",
    text: "Words live in Sanity and are edited in Sanity Studio, so copy can change without touching a component.",
    focus: ["sanity", "studio", "editedIn", "copy", "output"],
  },
  {
    label: "What a user sees",
    text: "Everything a user sees comes from just two places: the code and the copy.",
    focus: ["code", "sanity", "renders", "copy", "output"],
  },
];

export default function SourceMapWalkthrough() {
  /* -1 is "no step yet": everything lit, no card highlighted. */
  const [step, setStep] = useState(-1);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const figure = useRef<HTMLElement>(null);

  useEffect(() => {
    let io: IntersectionObserver | undefined;

    /*
      rootMargin shrinks the area being watched to a single line. A step
      counts as "intersecting" only while it's crossing that line, so exactly
      one is current at a time. No `root`, so the line is measured against the
      window, which works inside the drawer because the drawer fills the
      window's height.

      Where the line sits depends on the layout:
        side by side  55% down, roughly where your eye rests beside the map.
        stacked       85% down. The cards rise from the bottom over the map,
                      so a card should count as soon as it's in view near the
                      bottom edge. At 55% it only took over once it had slid
                      halfway up the map, covering it, which read as lag.

      Side by side is detected by asking whether the map sits to the right of
      the steps, rather than by duplicating the container query's breakpoint
      here in JavaScript, where it could drift out of step with the CSS.
      Rebuilt on resize, since turning a tablet can switch between the two.
    */
    function watch() {
      io?.disconnect();
      const fig = figure.current;
      const first = items.current[0];
      const sideBySide = !!fig && !!first && fig.getBoundingClientRect().left > first.getBoundingClientRect().left + 40;
      const line = sideBySide ? 55 : 85;
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.index));
          }
        },
        { rootMargin: `-${line}% 0px -${100 - line}% 0px` },
      );
      /* Watch each step's card, not the whole step block around it, so a
         step only becomes current once its words are actually on screen. */
      items.current.forEach((el) => el?.firstElementChild && io!.observe(el.firstElementChild));
    }

    watch();
    window.addEventListener("resize", watch);
    return () => {
      io?.disconnect();
      window.removeEventListener("resize", watch);
    };
  }, []);

  return (
    <div
      /* The scroll story builds the map as this wrapper scrolls in. The
         timeline is set here, inline, because it has to sit on an ancestor
         of the map's pieces, and this wrapper is the one that scrolls
         normally; the map itself is pinned, so its own position stops
         changing once it sticks. */
      style={{ viewTimeline: "--source-map block" } as CSSProperties}
      className="col-span-12 mt-2 grid grid-cols-12 gap-x-6"
    >
      {/*
        The pinned map. self-start stops the grid stretching it to the full
        height of the steps column, which would leave sticky with nothing to
        do: a sticky element only moves while it's shorter than its parent.

        top-5 is 20px, but measured from INSIDE the drawer's 56/64px top
        padding (sticky stops at the padding edge), so the map pins about
        80px down, just under the story's chapter bar.
      */}
      <figure
        ref={figure}
        className="sticky top-5 col-span-12 self-start rounded-card border border-border bg-sand-50 px-4 pt-4 pb-3 @xl:pt-6 @xl:pb-5 @min-[860px]:col-span-8 @min-[860px]:col-start-5 @min-[860px]:row-start-1"
      >
        <SourceMap focus={STEPS[step]?.focus} compact />
      </figure>

      {/*
        The steps. Each takes most of a screen's height, so scrolling feels
        like turning a page and only one step is near the line at a time.

        Narrow: z-[1] so the cards slide OVER the pinned map rather than under
        it (the map has no z-index, so 1 is enough). Kept that low on purpose:
        the story's chapter bar is z-[5], and at z-10 the cards slid over the
        bar too on their way off the top of the screen. The cards sit at the
        bottom of their space so they cover as little of the map as they can.
        Wide: side by side with the map, no card needed.

        Narrow also pulls the list up by 45vh, under the map's lower half, and
        shortens the first step to 50vh. Without that, the first card
        waited below the whole map plus a 70vh block, about a screen and a
        half of scrolling after the map had already arrived. Now it rises into
        view as the map settles into its pinned spot.
      */}
      <ol className="relative z-[1] col-span-12 -mt-[45vh] @min-[860px]:mt-0 @min-[860px]:col-span-4 @min-[860px]:col-start-1 @min-[860px]:row-start-1">
        {STEPS.map((s, i) => (
          <li
            key={s.label}
            ref={(el) => {
              items.current[i] = el;
            }}
            className={`flex items-end pb-6 @min-[860px]:min-h-[70vh] @min-[860px]:items-center @min-[860px]:pb-0 ${
              i === 0 ? "min-h-[50vh]" : "min-h-[70vh]"
            }`}
          >
            <div
              data-index={i}
              className={`rounded-card border border-border bg-bg/95 p-4 shadow-lg backdrop-blur-md transition-opacity duration-300 @min-[860px]:border-0 @min-[860px]:bg-transparent @min-[860px]:p-0 @min-[860px]:shadow-none @min-[860px]:backdrop-blur-none ${
                i === step ? "opacity-100" : "@min-[860px]:opacity-35"
              }`}
            >
              <p className="kat-mono-xs tracking-wider text-ink-light">{s.label}</p>
              <p className="kat-body-md mt-3 text-ink-dark">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
