import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./source-map.module.css";

/*
  Source of truth map: which part of the design system holds which detail.

  Rebuilt in code from Katie's drawing rather than shown as an image, so it
  stays sharp at any size, uses the site's own type and colours, and its words
  are real text a screen reader (or a search) can read.

  ── How it's drawn ────────────────────────────────────────────────────────────
  Two layers sharing one coordinate system:

    • HTML boxes, absolutely placed. HTML because box text has to wrap, and SVG
      text doesn't.
    • An SVG of lines on top, for the connectors.

  Across, everything is a PERCENTAGE of the map's width. Down, everything is in
  PIXELS. That split is the trick that keeps it readable: when the drawer gets
  wider or narrower only the horizontal spacing flexes, and the text stays the
  size it was set at. Scale the whole drawing instead (an image, or an SVG with
  a viewBox) and the text shrinks with it, to about 6px in a phone sheet.

  It does have a floor. Below 530px the boxes would get too thin for their
  words (530 rather than a rounder 600 so it fits whole beside the steps when
  the contents rail takes its share of a 1440px window), so the map stops shrinking there and scrolls sideways instead, which is
  what happens in a phone sheet.

  ── Ids, stages and focus ─────────────────────────────────────────────────────
  Every piece has an `id`, so the walkthrough beside the map can name what to
  light up (the `focus` prop). Lit pieces stay, the rest fade back, and lines
  that light up draw themselves from their source to their arrowhead.

  Every piece is also two elements, an outer and an inner. The outer carries
  data-stage (0 rules, 1 sources, 2 views, 3 output) for the scroll story's
  build; the inner carries the focus fade. They're split because both are
  opacity, and an element can only run one opacity animation: the build would
  hold the outer at full opacity forever and the fade would never show.
*/

/* Columns, as % of the map's width. A thin gutter on the left for the row names,
   then four equal columns. The two gaps that carry "mirrors" labels are wider
   than the last one, which carries nothing. */
const COL = {
  figma: { x: 3.5, w: 19 },
  crd: { x: 31.5, w: 19 },
  code: { x: 59.5, w: 19 },
  sanity: { x: 81, w: 19 },
};

/* A point a given fraction of the way across a column. Lines leave and land at
   these, so a box can be moved by editing COL alone. */
const at = (c: keyof typeof COL, f: number) => COL[c].x + COL[c].w * f;
const right = (c: keyof typeof COL) => COL[c].x + COL[c].w;

/* Rows, in px from the top of the map. */
const ROW = {
  rules: { y: 0, h: 76 },
  sources: { y: 160, h: 120 },
  views: { y: 372, h: 44 },
  output: { y: 500, h: 44 },
};
const HEIGHT = ROW.output.y + ROW.output.h;
const bottom = (r: keyof typeof ROW) => ROW[r].y + ROW[r].h;
const middle = (r: keyof typeof ROW) => ROW[r].y + ROW[r].h / 2;

type Stage = 0 | 1 | 2 | 3;

/* Every id a step can name. A union rather than plain strings, so a typo in
   a step's focus list is a type error instead of a box that silently never
   lights up. */
export type MapId =
  | "crdSkill"
  | "agents"
  | "figma"
  | "crd"
  | "code"
  | "sanity"
  | "foundations"
  | "storybook"
  | "studio"
  | "output"
  | "governsSkill"
  | "writes"
  | "governsCode"
  | "tokens"
  | "mirrorsFigma"
  | "mirrorsCode"
  | "livesIn"
  | "docs"
  | "codeStorybook"
  | "editedIn"
  | "review"
  | "renders"
  | "copy";

/* ── The pieces ─────────────────────────────────────────────────────────────── */

const SOURCES: {
  id: MapId;
  title: string;
  owns: string;
  col: keyof typeof COL;
  row: "rules" | "sources";
  stage: Stage;
}[] = [
  { id: "crdSkill", title: "CRD skill", owns: "Writes and updates CRDs", col: "crd", row: "rules", stage: 0 },
  { id: "agents", title: "AGENTS.md", owns: "Owns: rules for every component", col: "code", row: "rules", stage: 0 },
  {
    id: "figma",
    title: "Figma master component",
    owns: "Owns: spacing, visual spec, token bindings",
    col: "figma",
    row: "sources",
    stage: 1,
  },
  {
    id: "crd",
    title: "Component Reference Document",
    owns: "Owns: variants, props, states",
    col: "crd",
    row: "sources",
    stage: 1,
  },
  {
    id: "code",
    title: "Codebase component",
    owns: "Owns: prop types, signatures",
    col: "code",
    row: "sources",
    stage: 1,
  },
  {
    id: "sanity",
    title: "Sanity content",
    owns: "Owns: copy shown to customers",
    col: "sanity",
    row: "sources",
    stage: 1,
  },
];

const PILLS: { id: MapId; label: string; x: number; w: number; row: "views" | "output"; stage: Stage }[] = [
  { id: "foundations", label: "Ffern Foundations", x: COL.figma.x, w: COL.figma.w, row: "views", stage: 2 },
  { id: "storybook", label: "Storybook", x: 45.5, w: 21.5, row: "views", stage: 2 },
  { id: "studio", label: "Sanity Studio", x: 85.5, w: 14.5, row: "views", stage: 2 },
  { id: "output", label: "What a user sees", x: 68, w: 21, row: "output", stage: 3 },
];

/* Where the vertical lines run. Named once because each is used by a line AND
   by the label sitting on it. */
const X = {
  writes: at("crd", 0.5),
  governs: at("code", 0.75),
  tokensFrom: at("figma", 0.5),
  tokensTo: at("code", 0.2),
  livesIn: at("figma", 0.5),
  docs: at("crd", 0.88),
  codeToStorybook: at("code", 0.2),
  renders: at("code", 0.75),
  copy: at("sanity", 0.1),
  editedIn: 85.5 + 14.5 / 2,
};

/* The y the tokens line crosses at, between the rules and sources rows. */
const TOKENS_Y = 128;

type Seg = { x1: number; y1: number; x2: number; y2: number };

/*
  A connector: one or more straight segments, drawn in order. The arrowhead
  sits on the end of the last segment (and the start of the first, for a
  two-way line).
*/
type Connector = {
  id: MapId;
  segs: Seg[];
  head?: "end" | "both";
  dashed?: boolean;
  stage: Stage;
};

const CONNECTORS: Connector[] = [
  // AGENTS.md governs the CRD skill (right to left).
  {
    id: "governsSkill",
    segs: [{ x1: COL.code.x, y1: middle("rules"), x2: right("crd"), y2: middle("rules") }],
    head: "end",
    stage: 0,
  },
  // CRD skill writes the CRD.
  {
    id: "writes",
    segs: [{ x1: X.writes, y1: bottom("rules"), x2: X.writes, y2: ROW.sources.y }],
    head: "end",
    stage: 1,
  },
  // AGENTS.md governs the codebase component.
  {
    id: "governsCode",
    segs: [{ x1: X.governs, y1: bottom("rules"), x2: X.governs, y2: ROW.sources.y }],
    head: "end",
    stage: 1,
  },
  // Tokens sync from Figma to code: up, across, down.
  {
    id: "tokens",
    segs: [
      { x1: X.tokensFrom, y1: ROW.sources.y, x2: X.tokensFrom, y2: TOKENS_Y },
      { x1: X.tokensFrom, y1: TOKENS_Y, x2: X.tokensTo, y2: TOKENS_Y },
      { x1: X.tokensTo, y1: TOKENS_Y, x2: X.tokensTo, y2: ROW.sources.y },
    ],
    head: "end",
    stage: 1,
  },
  // Figma and code both mirror into the CRD.
  {
    id: "mirrorsFigma",
    segs: [{ x1: right("figma"), y1: middle("sources"), x2: COL.crd.x, y2: middle("sources") }],
    head: "end",
    stage: 1,
  },
  {
    id: "mirrorsCode",
    segs: [{ x1: COL.code.x, y1: middle("sources"), x2: right("crd"), y2: middle("sources") }],
    head: "end",
    stage: 1,
  },
  // Sources down into the places you look.
  {
    id: "livesIn",
    segs: [{ x1: X.livesIn, y1: bottom("sources"), x2: X.livesIn, y2: ROW.views.y }],
    head: "end",
    stage: 2,
  },
  {
    id: "docs",
    segs: [{ x1: X.docs, y1: bottom("sources"), x2: X.docs, y2: ROW.views.y }],
    head: "end",
    stage: 2,
  },
  {
    id: "codeStorybook",
    segs: [{ x1: X.codeToStorybook, y1: bottom("sources"), x2: X.codeToStorybook, y2: ROW.views.y }],
    head: "end",
    stage: 2,
  },
  // Sanity Studio edits Sanity content (pointing UP).
  {
    id: "editedIn",
    segs: [{ x1: X.editedIn, y1: ROW.views.y, x2: X.editedIn, y2: bottom("sources") }],
    head: "end",
    stage: 2,
  },
  // Foundations and Storybook review each other.
  {
    id: "review",
    segs: [{ x1: right("figma"), y1: middle("views"), x2: 45.5, y2: middle("views") }],
    head: "both",
    dashed: true,
    stage: 2,
  },
  // Code and copy are what a user ends up seeing.
  {
    id: "renders",
    segs: [{ x1: X.renders, y1: bottom("sources"), x2: X.renders, y2: ROW.output.y }],
    head: "end",
    stage: 3,
  },
  {
    id: "copy",
    segs: [{ x1: X.copy, y1: bottom("sources"), x2: X.copy, y2: ROW.output.y }],
    head: "end",
    stage: 3,
  },
];

/*
  Words on the lines, each tied to the connector it names so it lights up
  and fades with it. `onLine` labels sit ON a line and get a background chip,
  which is what visually breaks the line around the word. The others sit just
  above or below a horizontal line and need no chip.
*/
const LABELS: { of: MapId; text: string; x: number; y: number; onLine?: boolean; stage: Stage }[] = [
  { of: "governsSkill", text: "governs", x: (COL.code.x + right("crd")) / 2, y: middle("rules") - 10, stage: 0 },
  { of: "writes", text: "writes", x: X.writes, y: 104, onLine: true, stage: 1 },
  { of: "governsCode", text: "governs", x: X.governs, y: 104, onLine: true, stage: 1 },
  { of: "tokens", text: "tokens sync to", x: (X.writes + X.tokensTo) / 2, y: TOKENS_Y, onLine: true, stage: 1 },
  { of: "mirrorsFigma", text: "mirrors", x: (right("figma") + COL.crd.x) / 2, y: middle("sources") - 10, stage: 1 },
  { of: "mirrorsCode", text: "mirrors", x: (right("crd") + COL.code.x) / 2, y: middle("sources") - 10, stage: 1 },
  { of: "livesIn", text: "lives in", x: X.livesIn, y: 326, onLine: true, stage: 2 },
  { of: "docs", text: "docs page", x: X.docs, y: 326, onLine: true, stage: 2 },
  { of: "editedIn", text: "edited in", x: X.editedIn, y: 326, onLine: true, stage: 2 },
  { of: "review", text: "review", x: (right("figma") + 45.5) / 2, y: middle("views") - 10, stage: 2 },
  { of: "review", text: "sets reviewed", x: (right("figma") + 45.5) / 2, y: middle("views") + 11, stage: 2 },
  { of: "renders", text: "renders", x: X.renders, y: 458, onLine: true, stage: 3 },
  { of: "copy", text: "copy", x: X.copy, y: 458, onLine: true, stage: 3 },
];

const ROW_NAMES: { name: string; row: keyof typeof ROW; stage: Stage }[] = [
  { name: "Rules", row: "rules", stage: 0 },
  { name: "Sources", row: "sources", stage: 1 },
  { name: "Views", row: "views", stage: 2 },
  { name: "Output", row: "output", stage: 3 },
];

/* The same connections written out, for anyone not seeing the lines. */
const READ_OUT = [
  "AGENTS.md owns the rules for every component. It governs the CRD skill and the codebase component.",
  "The CRD skill writes and updates the Component Reference Documents.",
  "The Figma master component owns spacing, the visual spec and token bindings. Its tokens sync to the codebase, it mirrors into the CRD, and it lives in Ffern Foundations.",
  "The Component Reference Document owns variants, props and states. It becomes the docs page in Storybook.",
  "The codebase component owns prop types and signatures. It mirrors into the CRD, shows in Storybook, and renders what a user sees.",
  "Sanity content owns the copy shown to customers. It is edited in Sanity Studio and supplies the copy a user sees.",
  "Ffern Foundations and Storybook are reviewed against each other, and Storybook sets what is reviewed.",
];

/*
  The horizontal middle of each box, in %. Used on a phone, where the map is
  cropped: when a step lights something up, the map slides sideways to bring
  it into view.
*/
const CENTRE: Partial<Record<MapId, number>> = {
  ...Object.fromEntries(SOURCES.map((s) => [s.id, COL[s.col].x + COL[s.col].w / 2])),
  ...Object.fromEntries(PILLS.map((p) => [p.id, p.x + p.w / 2])),
};

/* ── Rendering ──────────────────────────────────────────────────────────────── */

const pct = (n: number) => `${n}%`;

/*
  An arrowhead, as its own little SVG placed at the line's tip, rather than an
  SVG <marker>. A marker is glued to its line and appears the instant the line
  does; drawn separately, the head can wait until the line has finished
  drawing and then arrive, which is what makes the line read as travelling
  somewhere.

  It's drawn pointing down with its tip at 0,0 and turned to face the line.
  The 1×1 size is only there because an SVG of zero size isn't drawn at all;
  overflow lets the head spill out of it.
*/
function Head({
  x,
  y,
  dir,
  delay,
}: {
  x: number;
  y: number;
  dir: "up" | "down" | "left" | "right";
  /* When to arrive, in the walkthrough's redraw. Only bent lines pass one:
     their last segment finishes later, so their head has to wait longer. */
  delay?: number;
}) {
  const turn = { down: 0, up: 180, right: -90, left: 90 }[dir];
  return (
    <svg
      x={pct(x)}
      y={y}
      width="1"
      height="1"
      overflow="visible"
      data-head
      style={delay ? ({ "--head-delay": `${delay}s` } as CSSProperties) : undefined}
    >
      <path
        d="M-3.5 -6.5 L0 0 L3.5 -6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        transform={`rotate(${turn})`}
      />
    </svg>
  );
}

/* Which way a segment points, read off its two ends. */
function direction(s: Seg, reverse = false): "up" | "down" | "left" | "right" {
  const [dx, dy] = reverse ? [s.x1 - s.x2, s.y1 - s.y2] : [s.x2 - s.x1, s.y2 - s.y1];
  if (dy !== 0) return dy > 0 ? "down" : "up";
  return dx > 0 ? "right" : "left";
}

export default function SourceMap({
  focus = [],
  compact = false,
  className = "",
}: {
  /* What to light up. Empty means everything is lit and nothing is faded. */
  focus?: MapId[];
  /* For the walkthrough, where the map is pinned to the screen and every
     pixel of height counts. On a phone it drops the legend (the steps explain
     the shapes instead) and the "scroll sideways" hint (the map slides itself
     to each step). Without this, the pinned map was taller than the phone
     sheet and its bottom row was cut off. */
  compact?: boolean;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const focusing = focus.length > 0;
  const on = (id: MapId) => (focusing && focus.includes(id) ? true : undefined);

  /*
    On a phone the map is wider than the screen. When the focus changes,
    slide it so the middle of what's lit sits in the middle of the view.
    Does nothing when the whole map already fits, because then there is
    nothing to scroll.
  */
  const key = focus.join(",");
  useEffect(() => {
    const el = scroller.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const xs = focus.map((id) => CENTRE[id]).filter((x): x is number => x !== undefined);
    if (!xs.length) return;
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    el.scrollTo({ left: (mid / 100) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
    // `key` stands in for `focus`, which is a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div className={`${styles.map} ${className}`} data-focusing={focusing || undefined}>
      {/* Legend first, so the shapes are named before you meet them. Plain
          HTML so it wraps on its own at narrow widths. */}
      <ul
        className={`kat-mono-xs flex-wrap gap-x-6 gap-y-3 text-ink-mid ${compact ? "hidden @xl:flex" : "flex"}`}
        aria-hidden
      >
        <li className="flex items-center gap-2">
          <span className="h-3 w-5 rounded-[2px] border border-border-dark bg-ash-50" />
          Source: the one place a detail lives
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-5 rounded-full border border-sand-200 bg-sand-100" />
          Where you look
        </li>
        <li className="flex items-center gap-2">
          <span className="w-5 border-t border-dashed border-ink-mid" />
          Review
        </li>
      </ul>

      {/* The scroller. Only this scrolls sideways, never the drawer, and only
          when the map is at its 530px floor. tabIndex lets a keyboard user
          focus it and scroll with the arrow keys. */}
      <div
        ref={scroller}
        className={`-mx-4 overflow-x-auto px-4 pb-2 ${compact ? "@xl:mt-8" : "mt-8"}`}
        tabIndex={0}
        role="region"
        aria-label="Source of truth map"
      >
        <div className="relative min-w-[530px]" style={{ height: HEIGHT }} aria-hidden>
          {/* Row names, turned on their side to cost as little width as
              possible. They never fade: they're the map's grid, not a part
              of it. */}
          {ROW_NAMES.map(({ name, row, stage }) => (
            <span
              key={name}
              data-stage={stage}
              className="kat-mono-xs absolute left-0 flex w-[3.5%] items-center justify-start text-ink-light [writing-mode:vertical-rl] rotate-180"
              style={{ top: ROW[row].y, height: ROW[row].h }}
            >
              {name}
            </span>
          ))}

          {/* Connectors. No viewBox on purpose: without one, SVG units are
              plain CSS pixels and % of the svg's own box, which is exactly the
              split described at the top.

              pathLength="1" tells the browser to measure each line as length
              1, whatever its real length. That's what lets one CSS rule draw
              every line: dash it to length 1 and slide the dash from 1 to 0.
              Without it each line would need its own length in pixels, which
              changes every time the map's width does. The dashed review line
              skips it, since its dashes are real pixels. */}
          <svg className="absolute inset-0 h-full w-full overflow-visible text-ink-mid">
            {CONNECTORS.map((c) => {
              const first = c.segs[0];
              const last = c.segs[c.segs.length - 1];
              return (
                <g key={c.id} data-stage={c.stage}>
                  <g data-piece data-on={on(c.id)}>
                    {c.segs.map((s, i) => (
                      <line
                        key={i}
                        x1={pct(s.x1)}
                        y1={s.y1}
                        x2={pct(s.x2)}
                        y2={s.y2}
                        stroke="currentColor"
                        strokeWidth="1"
                        strokeLinecap="square"
                        pathLength={c.dashed ? undefined : 1}
                        strokeDasharray={c.dashed ? "4 4" : "1"}
                        data-dashed={c.dashed || undefined}
                        /* Each segment of a bent line takes its turn, so the
                           line travels round the corner instead of all three
                           pieces growing at once. */
                        style={{ animationDelay: c.segs.length > 1 ? `${i * 0.18}s` : undefined }}
                      />
                    ))}
                    {c.head && (
                      <Head
                        x={last.x2}
                        y={last.y2}
                        dir={direction(last)}
                        delay={c.segs.length > 1 ? (c.segs.length - 1) * 0.18 + 0.55 : undefined}
                      />
                    )}
                    {c.head === "both" && <Head x={first.x1} y={first.y1} dir={direction(first, true)} />}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Sources: square cornered, white, the places a detail lives. */}
          {SOURCES.map((s) => (
            <div
              key={s.id}
              data-stage={s.stage}
              className="absolute"
              style={{
                left: pct(COL[s.col].x),
                width: pct(COL[s.col].w),
                top: ROW[s.row].y,
                height: ROW[s.row].h,
              }}
            >
              <div
                data-piece
                data-on={on(s.id)}
                className="flex h-full flex-col items-center justify-center gap-1 rounded-[3px] border border-border-dark bg-ash-50 px-2.5 text-center"
              >
                <span className="font-sans text-[0.8125rem] leading-[1.3] font-medium text-balance text-ink">
                  {s.title}
                </span>
                <span className="font-sans text-[0.6875rem] leading-[1.4] text-balance text-ink-mid">
                  {s.owns}
                </span>
              </div>
            </div>
          ))}

          {/* Views and output: rounded, sand, the places you go and look. */}
          {PILLS.map((p) => (
            <div
              key={p.id}
              data-stage={p.stage}
              className="absolute"
              style={{ left: pct(p.x), width: pct(p.w), top: ROW[p.row].y, height: ROW[p.row].h }}
            >
              <div
                data-piece
                data-on={on(p.id)}
                className="flex h-full items-center justify-center rounded-full border border-sand-200 bg-sand-100 px-2 text-center font-sans text-[0.8125rem] leading-[1.2] text-balance text-ink"
              >
                {p.label}
              </div>
            </div>
          ))}

          {/* Line labels. Centred on their point with a translate, so the
              coordinates above can name the middle of the word. */}
          {LABELS.map((l, i) => (
            <span
              key={i}
              data-stage={l.stage}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct(l.x), top: l.y }}
            >
              <span
                data-piece
                data-on={on(l.of)}
                className={`kat-mono-xs block whitespace-nowrap text-ink-mid ${
                  l.onLine ? "bg-sand-50 px-1.5 py-1" : ""
                }`}
              >
                {l.text}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Only shown when the map is cropped. Measured against the case's
          @container: at 562px the panel's inner width reaches the map's 530px
          floor, and from there the whole map is visible. */}
      <p
        className={`kat-mono-xs mt-3 text-ink-light @min-[562px]:hidden ${compact ? "hidden" : ""}`}
        aria-hidden
      >
        Scroll sideways for the whole map &rarr;
      </p>

      <ul className="sr-only">
        {READ_OUT.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
