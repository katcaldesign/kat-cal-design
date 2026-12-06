import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import type { Problem } from "./design-system";
import styles from "./design-system-story.module.css";

/*
  The design system case as one scroll, from the problem to the answer.

  A mock, set beside the tabs layout so the two can be compared (the LAYOUT
  switch in design-system.tsx). Same words, different telling:

    1. BEFORE. Each problem gets a screen of its own, with its number large on
       one side. The number drifts up slower than the text as you scroll, which
       is the parallax: two layers moving at different speeds read as depth.
    2. THE TURN. One line on its own, where the story changes direction.
    3. SOLUTION. The solution parts, passed in as children. When the source of
       truth map scrolls into view it builds itself a row at a time, rules,
       then sources, then views, then output, which is the order you'd explain
       it out loud.

  All the motion is CSS (see the .module.css beside this file), driven by
  scroll position rather than time, so nothing runs in JavaScript while you
  scroll and it can't fall out of step with your thumb. Browsers that don't
  support scroll-driven animation, and anyone who has asked their device for
  less motion, get the same page standing still.

  ── Two ways to find your place ───────────────────────────────────────────────
  `nav` picks how the story shows where you are, so the two can be compared:

    "chapters"  a bar pinned across the top naming the chapter you're in.
    "contents"  a contents list pinned down the left, every section listed,
                the current one marked, each one a link. Needs width, so it
                only appears in a wide drawer (an 1100px+ case); narrower than
                that it falls back to the chapter bars.
*/

/*
  A chapter: its name pinned to the top of the drawer while you're inside it,
  then pushed off by the next one. position: sticky does all of that on its
  own, because a sticky element only sticks within its parent, here the
  chapter.

  Its top is pulled up by the drawer's own top padding (56px, 64px from md).
  A sticky element stops at the scroll area's padding edge, not its outer
  edge, so top: 0 left the bar hovering 64px down with text scrolling past
  above it. A negative top equal to the padding puts it flush with the top.

  Its height lines its words up with the floating close button at its left,
  so the two read as one strip.

  z-[5], one under the close button's z-10. Both share a stacking layer and
  the bar comes later in the page, so at an equal z it would sit on top and
  swallow every click meant for "Close".

  The negative margins pull the bar out to the drawer's edges (SidePanel pads
  its content 24px, 40px from md) so text scrolling underneath doesn't show
  in a strip either side of it. Its words sit in an inner MEASURE box, so on
  a very wide screen they line up with the content below instead of hugging
  the drawer's edges.
*/

/*
  The drawer for this case runs all the way to the site's sidebar, which on a
  big monitor is over 2000px. Text and the map stop at 1152px (max-w-6xl, the
  same cap as the main page column), so lines stay a readable length while
  the drawer itself gets the room.

  Held to the LEFT, not centred. The drawer's "Close" sits at its top left,
  on the content's left edge, the way the other cases (Steeds, sign-in) line
  up. Centred, the content drifted hundreds of pixels right of "Close" on a
  big screen and the two stopped reading as one column. Any spare width now
  collects on the right instead.
*/
export const MEASURE = "w-full max-w-6xl";

/*
  The contents version is wider overall: an 11rem rail plus the content beside
  it would squeeze the content well under 1152px, so the pair is allowed up to
  1440px instead. Left-aligned for the same reason as MEASURE, so the rail
  starts directly under "Close".
*/
export const WIDE_MEASURE = "w-full max-w-[90rem]";

/*
  The contents rail appears, and the chapter bars go, at a story width of
  1100px: the classes below all say @min-[1100px]/story.

  "/story" names WHICH container to measure. The story column is a container
  of its own (so the map and tokens measure the column they get), and an
  unnamed query asks the nearest container. Inside the column that's the
  column itself, about 880px wide, so the bars never hid. Naming the outer
  wrapper `@container/story` makes these queries skip past the column to it.

  Written out in full each time rather than built from a shared variable,
  because Tailwind finds the classes to generate by reading the source as
  plain text; a class assembled at runtime never appears whole, so it's
  never made.
*/

export type Nav = "chapters" | "contents";

type Item = { id: string; label: string };
type Group = { label: string; items: Item[] };

function Chapter({
  name,
  hideWhenRail,
  measure,
  children,
}: {
  name: string;
  hideWhenRail: boolean;
  measure: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div
        className={`sticky -top-14 z-[5] -mx-6 flex h-[3.75rem] items-center border-b border-border bg-bg/85 px-6 backdrop-blur-md md:-top-16 md:-mx-10 md:h-[4.25rem] md:px-10 ${
          hideWhenRail ? "@min-[1100px]/story:hidden" : ""
        }`}
      >
        <div className={`flex items-center ${measure}`}>
          {/* The drawer's floating "Close" sits at the left of this same strip,
              so the chapter name starts 80px in to clear it. */}
          <h3 className="kat-mono-sm pl-20 tracking-wider text-ink">{name}</h3>
        </div>
      </div>
      {children}
    </section>
  );
}

/*
  The contents rail. Pinned with position: sticky, like the map; top-0 puts
  it at the drawer's top padding edge, 64px down, just clear of "Close".

  Which section is current is found the same way the walkthrough finds its
  step: an IntersectionObserver watching every section against a line 35% of
  the way down the screen. A link click scrolls smoothly to its section
  rather than jumping, and marks it straight away instead of waiting for the
  scroll to arrive.
*/
function Contents({ groups }: { groups: Group[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-35% 0px -64% 0px" },
    );
    groups
      .flatMap((g) => g.items)
      .forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el) io.observe(el);
      });
    return () => io.disconnect();
  }, [groups]);

  function go(e: MouseEvent, id: string) {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
  }

  return (
    <nav aria-label="Contents" className="sticky top-0 hidden self-start pt-1 @min-[1100px]/story:block">
      {groups.map((g) => {
        const inGroup = g.items.some((i) => i.id === active);
        return (
          <div key={g.label} className="mb-8">
            <p
              className={`kat-mono-xs tracking-wider transition-colors ${inGroup ? "text-ink" : "text-ink-light"}`}
            >
              {g.label}
            </p>
            {/* A hairline down the side, with the current item's own segment
                darkened over it: a quiet "you are here" that doesn't need a
                fill or a bullet. */}
            <ul className="mt-3 border-l border-border">
              {g.items.map((item) => {
                const on = item.id === active;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => go(e, item.id)}
                      aria-current={on ? "location" : undefined}
                      className={`kat-body-sm -ml-px block border-l py-1.5 pl-3 transition-colors ${
                        on ? "border-ink text-ink" : "border-transparent text-ink-mid hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export default function DesignSystemStory({
  before,
  parts,
  nav = "chapters",
  children,
}: {
  before: Problem[];
  /* The solution parts' ids and titles, for the contents rail. The parts
     themselves come in as children. */
  parts: Item[];
  nav?: Nav;
  children: ReactNode;
}) {
  const contents = nav === "contents";
  /* With the rail, sections fill their column, which is already capped by
     WIDE_MEASURE; without it, each section caps and centres itself. */
  const measure = contents ? "w-full" : MEASURE;

  const groups: Group[] = [
    { label: "Before", items: before.map((p, i) => ({ id: `ds-before-${i}`, label: p.short })) },
    { label: "Solution", items: parts },
  ];

  const story = (
    <>
      <Chapter name="Before" hideWhenRail={contents} measure={measure}>
        {before.map((p, i) => (
          /* Each problem takes most of a screen. The empty space is the point:
             one problem at a time, rather than five in a pile.
             scroll-mt-8 leaves a little air above it when a contents link
             scrolls it into view. */
          <article
            key={p.lead}
            id={`ds-before-${i}`}
            className={`grid min-h-[55vh] scroll-mt-8 grid-cols-12 items-center gap-x-6 py-12 ${measure}`}
          >
            <div className={`col-span-12 @2xl:col-span-5 ${styles.stat}`}>
              <p className="font-sans text-[3.5rem] leading-none font-medium tracking-[-0.03em] text-ink @2xl:text-[4.5rem]">
                {p.stat}
              </p>
              <p className="kat-mono-xs mt-4 tracking-wider text-ink-light">{p.statNote}</p>
            </div>
            <p
              className={`kat-body-md col-span-12 mt-8 text-ink-dark @2xl:col-span-7 @2xl:mt-0 ${styles.rise}`}
            >
              <strong className="font-semibold text-ink">{p.lead}</strong> {p.rest}
            </p>
          </article>
        ))}
      </Chapter>

      {/* The turn. Draft copy by Claude: the five problems share one cause,
          and naming it is what sets up the map. */}
      <div className={`flex min-h-[60vh] flex-col justify-center py-16 ${measure}`}>
        <p className={`kat-body-lg text-ink-mid ${styles.turn}`}>Five problems, one cause:</p>
        <p
          className={`mt-3 font-sans text-[2rem] leading-[1.15] font-medium tracking-[-0.02em] text-balance text-ink @2xl:text-[2.75rem] ${styles.turn}`}
        >
          nothing had a single source of truth.
        </p>
      </div>

      <Chapter name="Solution" hideWhenRail={contents} measure={measure}>
        <div className={`mt-12 grid grid-cols-12 gap-x-6 ${measure}`}>{children}</div>
      </Chapter>
    </>
  );

  /* ds-story is a plain global class, not a module one, so the map's own
     stylesheet can tell it's inside the story and run its build. */
  if (!contents) return <div className={`ds-story mt-16 ${styles.story}`}>{story}</div>;

  /*
    Rail and story side by side, 80px apart (gap-x-20): at 48px the rail's
    links ran too close to the writing and read as part of it. The story column is its own @container, so
    everything inside it (the walkthrough's side-by-side switch, the tokens
    split) measures the column it actually has, not the whole drawer.
    min-w-0 lets a grid column shrink below its content's natural width,
    which the map's sideways scroller needs.
  */
  return (
    <div className={`@container/story ${WIDE_MEASURE}`}>
      <div
        className={`ds-story mt-16 ${styles.story} @min-[1100px]/story:grid @min-[1100px]/story:grid-cols-[11rem_minmax(0,1fr)] @min-[1100px]/story:gap-x-20`}
      >
        <Contents groups={groups} />
        <div className="@container min-w-0">{story}</div>
      </div>
    </div>
  );
}
