"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { Case } from "../../../lib/work";
import { CaseArticle, CaseHeader } from "./case-layout";
import DesignSystemStory, { MEASURE, WIDE_MEASURE, type Nav } from "./design-system-story";
import SourceMapWalkthrough from "./source-map-walkthrough";
import TokensDiagram from "./tokens-diagram";

/*
  Ffern design system: the case detail, rendered inside the WORK drawer.

  The header is the shared one from case-layout.tsx, so it lines up with the
  other cases. The rest is this case's own.

  The "before" paragraphs are Katie's words, kept as written.

  The header paragraph is a first pass by Claude. Replace it.
*/

/*
  Two layouts for the same words, while Katie decides between them:

    "tabs"   Before and Solution as tabs you switch between.
    "story"  one long scroll from the problem to the answer, with the numbers
             drifting past and the source of truth map building itself row by
             row. Lives in design-system-story.tsx.

  Change the word to switch. Both read from BEFORE and SOLUTION below, so
  editing copy updates whichever is showing. Once one wins, the other can go.
*/
const LAYOUT: "tabs" | "story" = "story";

/*
  And within the story, how it shows where you are:
    "chapters"  a bar across the top naming the chapter.
    "contents"  a contents list down the left, each section a link (wide
                drawers only; narrower falls back to the chapter bars).
*/
const NAV: Nav = "contents";

/*
  Each problem with its lead sentence set apart, so it can be bold. Keeping it
  as its own string means nothing has to find the first full stop at render
  time (which "24×24" or "e.g." would one day get wrong).

  `stat` and `statNote` are the big number the story layout shows beside each
  problem; the tabs layout ignores them. They are a first pass by Claude,
  pulled from Katie's own figures. The last two have no figure behind them, so
  they lean on words. Check them.
*/
export type Problem = {
  lead: string;
  rest: string;
  stat: string;
  statNote: string;
  /* The problem in a few words, for the contents rail. */
  short: string;
};

const BEFORE: Problem[] = [
  {
    lead: "Design and code had drifted apart.",
    rest: "Storybook held 291 components. Only 56 of them (19%) had any counterpart in Figma, and only 41 (14%) shared a name.",
    short: "Design and code drifted",
    stat: "19%",
    statNote: "of components had a Figma counterpart",
  },
  {
    lead: "Icons had no grid.",
    rest: "There were 63 icon files across 22 different canvas sizes. Only 11 sat on a 24×24 grid. The rest were cropped tight to their artwork, down to sizes like 4×7 and 8×13, so no two icons lined up or scaled together. 36 had their colours hard-coded instead of inheriting the surrounding text colour. Without a shared vocabulary, the same idea had been drawn over and over: seven different ticks, four right chevrons and two PayPal marks.",
    short: "No icon grid",
    stat: "22",
    statNote: "canvas sizes across 63 icons",
  },
  {
    lead: "Storybook had no clear structure.",
    rest: "It had 34 categories. Some overlapped: “Checkout”, “Basket”, “Checkout & Basket” and “Checkout and Basket” all existed side by side. Nine categories held a single component. “UI” was the default for anything that didn’t fit elsewhere: its 31 components ranged from buttons to a moon-phase widget to entire thank-you screens.",
    short: "Storybook had no structure",
    stat: "34",
    statNote: "Storybook categories, four of them for checkout",
  },
  {
    lead: "Documentation lived in the wrong place.",
    rest: "Designers spent hours on polished documentation pages in Figma that went stale as soon as the code moved on. Engineers didn’t read them. Nothing kept them true.",
    short: "Docs in the wrong place",
    stat: "Stale",
    statNote: "as soon as the code moved on",
  },
  {
    lead: "AI agents were working blind.",
    rest: "Engineers were increasingly building UI with AI agents, but the system’s knowledge was trapped in Figma pages agents couldn’t read. When an agent tried to read the Foundations file, the file was too big to load in one go. So agents guessed, and every guess added another one-off component.",
    short: "Agents working blind",
    stat: "Guessing",
    statNote: "every guess, another one-off component",
  },
];

/*
  The solution, one part at a time. `body` and `tokens` are optional so a part
  can be named before its copy or its visual exists; a missing body says so
  rather than leaving a gap that reads as a bug.
*/
const SOLUTION: {
  title: string;
  body?: string;
  /* The annotated tokens screen, built in code (tokens-diagram.tsx). `alt`
     describes it for screen readers, as an image's alt text would. */
  tokens?: { alt: string };
  /* The source of truth map. A flag rather than a component in the data so the
     list stays plain words and paths. */
  map?: boolean;
  /* Where an idea came from, on a line of its own under the body. Same
     colour as the body; it's only the line break that sets it apart. */
  credit?: string;
}[] = [
  {
    // Title and body are a first pass by Claude. Edit freely.
    title: "A single source of truth",
    body: "Every detail of a component now lives in exactly one place. Figma holds how it looks, the CRD holds how it behaves, the code holds its props and Sanity holds its words. Storybook, Foundations and Sanity Studio are where you go to look, not where anything is decided, so when two places disagree it’s clear which one is right.",
    credit:
      "My approach was inspired by Cassie Groos’ Hatch conference talk, “Design Systems in the Age of Agents: What Changes, What Doesn’t”.",
    map: true,
  },
  { title: "Component reference documents" },
  {
    title: "Semantic and component level tokens",
    tokens: {
      alt: "The Ffern sign-in screen annotated with the tokens behind each part: background.light, text.default, text.light, text.dark, feedback.success light, mid and dark, input field border and background, and text.link.terracotta.",
    },
  },
];

/*
  Prose sits at a readable measure: full width in a narrow drawer, eight of
  the twelve columns in a wide one, where full width would run past 100
  characters a line. Images take all twelve, because an annotated screen is
  only legible at size.
*/
const PROSE = "col-span-12 @4xl:col-span-8";

const TABS = [
  ["before", "Before"],
  ["solution", "Solution"],
] as const;

type Tab = (typeof TABS)[number][0];

/*
  The tab row, built to the WAI-ARIA tabs pattern so it works from a keyboard
  and a screen reader, not only a mouse: one tab stop for the whole row (the
  active tab), arrow keys move between tabs, and each tab names the panel it
  controls.

  Selection follows focus. With two short panels there is nothing slow to
  load, so making someone press Enter after arrowing would be a step for
  nothing.
*/
function Tabs({
  active,
  onChange,
  ids,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
  ids: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + TABS.length) % TABS.length;
    onChange(TABS[next][0]);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Before and solution"
      className="col-span-12 flex gap-2"
    >
      {TABS.map(([key, label], i) => {
        const selected = key === active;
        return (
          <button
            key={key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${ids}-${key}`}
            aria-selected={selected}
            aria-controls={`${ids}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`kat-mono-sm rounded-[4px] border px-3 py-1.5 uppercase tracking-wider transition-colors ${
              selected
                ? "border-ink bg-ink text-ink-inverse"
                : "border-border text-ink-mid hover:border-border-dark hover:text-ink"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/*
  The solution parts, in order. Its own component because both layouts show
  exactly this, and the story passes it in as its closing chapter.
*/
/*
  An id for each solution part, from its title ("A single source of truth"
  becomes "ds-a-single-source-of-truth"), so the contents rail can link to it.
*/
const partId = (title: string) => `ds-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const PARTS = SOLUTION.map((p) => ({ id: partId(p.title), label: p.title }));

function SolutionParts() {
  return SOLUTION.map((part, i) =>
    part.tokens ? (
      <VisualPart key={part.title} part={part} first={i === 0} />
    ) : (
      <div
        key={part.title}
        id={partId(part.title)}
        className={`col-span-12 grid scroll-mt-8 grid-cols-12 gap-x-6 gap-y-5 ${i > 0 ? "mt-9" : ""}`}
      >
        <h3 className={`kat-body-md font-semibold text-ink ${PROSE}`}>
          {part.title}
        </h3>
        <p
          className={`kat-body-md -mt-3 ${part.body ? "text-ink-dark" : "text-ink-light"} ${PROSE}`}
        >
          {part.body ?? "Copy to come."}
        </p>
        {part.credit && (
          <p className={`kat-body-md -mt-2 text-ink-dark ${PROSE}`}>
            {part.credit}
          </p>
        )}
        {part.map && <SourceMapWalkthrough />}
      </div>
    ),
  );
}

/*
  A part led by a visual, like the annotated tokens screen. In a narrow
  drawer it stacks, words then visual. From an 860px column (matching the
  walkthrough's switch, so the two change layout together) the
  words move to a column on the left and the visual takes the eight columns on
  the right, the same split as the map walkthrough above it, so the two
  sections share a left edge for their writing.

  Full width was too much on a wide desktop: the screen blew up to nearly
  1200px across, bigger than it's ever shown in the product, and the words
  sat stranded above it.
*/
function VisualPart({
  part,
  first,
}: {
  part: (typeof SOLUTION)[number];
  first: boolean;
}) {
  if (!part.tokens) return null;
  return (
    <div
      id={partId(part.title)}
      className={`col-span-12 grid scroll-mt-8 grid-cols-12 gap-x-6 gap-y-5 ${first ? "" : "mt-9"}`}
    >
      <div className="col-span-12 @min-[860px]:col-span-4">
        <h3 className="kat-body-md font-semibold text-ink">{part.title}</h3>
        <p
          className={`kat-body-md mt-2 ${part.body ? "text-ink-dark" : "text-ink-light"}`}
        >
          {part.body ?? "Copy to come."}
        </p>
      </div>
      {/* On sand, like the map panel, which is also the background the
          design was drawn on in Figma. */}
      <figure className="col-span-12 rounded-card border border-border bg-sand-75 px-4 py-6 @min-[860px]:col-span-8">
        <TokensDiagram label={part.tokens.alt} />
      </figure>
    </div>
  );
}

export default function DesignSystemCase({ c }: { c: Case }) {
  const [tab, setTab] = useState<Tab>("before");
  const ids = useId();

  const header = (
    <CaseHeader c={c} tools="Figma, Storybook, Claude Code">
      Taking ownership of Ffern&rsquo;s design system and restructuring it so
      that Figma, Storybook and the AI agents engineers build with all work from
      the same source.
    </CaseHeader>
  );

  if (LAYOUT === "story") {
    return (
      <CaseArticle>
        <div className={NAV === "contents" ? WIDE_MEASURE : MEASURE}>{header}</div>
        <DesignSystemStory before={BEFORE} parts={PARTS} nav={NAV}>
          <SolutionParts />
        </DesignSystemStory>
      </CaseArticle>
    );
  }

  return (
    <CaseArticle>
      {header}

      {/*
        Before and Solution as tabs, across the top of the section.

        Tabs rather than two sections one after the other because the two are
        meant to be compared, and switching in place keeps the reader at the
        same point on the page instead of scrolling past five paragraphs of
        problem to reach the answer.

        The tabs get their own row rather than the header's four column title
        slot, because the solution carries images that need the full width
        under them, and a panel starting at column 6 couldn't give it.

        Styled as the archive's filter chips, so the site has one look for
        "pick one of these" rather than two.
      */}
      <section className="mt-16">
        <hr className="border-0 border-t border-border" />
        <div className="mt-12 grid grid-cols-12 gap-x-6">
          <Tabs active={tab} onChange={setTab} ids={ids} />

          <div
            role="tabpanel"
            id={`${ids}-panel`}
            aria-labelledby={`${ids}-${tab}`}
            className="col-span-12 mt-8 grid grid-cols-12 gap-x-6 gap-y-5"
          >
            {tab === "before" ? (
              BEFORE.map(({ lead, rest }) => (
                <p key={lead} className={`kat-body-md text-ink-dark ${PROSE}`}>
                  <strong className="font-semibold text-ink">{lead}</strong>{" "}
                  {rest}
                </p>
              ))
            ) : (
              <SolutionParts />
            )}
          </div>
        </div>
      </section>
    </CaseArticle>
  );
}
