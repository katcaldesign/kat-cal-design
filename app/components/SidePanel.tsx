"use client";

/*
  SidePanel — the shared detail surface for the whole site.

  Used by WORK (case studies) and, later, ARCHIVE (project snippets). Rather
  than navigating to a new page, clicking an item slides its detail in over the
  current view:
    • desktop (md+) → a drawer from the RIGHT
    • mobile         → a BOTTOM SHEET sliding up

  Both come from the same element — only the transform axis changes per
  breakpoint (translate-x on desktop, translate-y on mobile).

  It's a "controlled" component: the PARENT owns whether it's open (a piece of
  state) and passes `open` + `onClose`. This component just renders the chrome
  (backdrop, panel, close button, scroll area) around whatever `children` it's
  given — so it knows nothing about cases or archive items, which is what makes
  it reusable.
*/

import { useEffect, useRef, useState } from "react";

export default function SidePanel({
  open,
  onClose,
  label,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label?: string;
  /*
    Opt a single opening into a roomier drawer. Some archive projects lead with
    a tall poster that wants to sit BESIDE the writing, and two columns inside
    the default 720px leaves ~300px each: too narrow to read the poster's
    annotations, too narrow for a comfortable line of text. Only kicks in at xl,
    where 1000px is still a drawer rather than the whole screen. Everything
    else — WORK, and archive projects without a poster — keeps the default,
    because widening a single column just stretches the text past a readable
    line length.

    "extra" is wider again, from lg up, for the design system case: a long
    scroll story whose source of truth map is the centrepiece and wants the
    room. It runs all the way to the site's sidebar: the window less the
    sidebar's 240px (15rem, the md:pl-60 in app/layout.tsx). The nav stays in
    view, dimmed, so it still reads as a drawer you can close rather than a new
    page. The case caps its own text width, so a huge monitor gives it air,
    not 200 character lines.
  */
  wide?: boolean | "extra";
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  /*
    Whether the content has been scrolled at all. The close control floats over
    the content rather than sitting in a header bar, so it needs to know when
    something has passed beneath it: at the top it's just a label on the panel's
    own background, and the moment content slides under it, it earns a glassy
    tag so it stays readable against whatever is there.
  */
  const [scrolled, setScrolled] = useState(false);

  // Side effects that only matter while the panel is OPEN: close on Escape,
  // lock background scroll, and move focus into the panel for keyboard/screen-
  // reader users. All undone on close (or unmount) via the cleanup return.
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    // Freeze the page behind the panel so scrolling the sheet doesn't scroll
    // the page too. Remember the previous value to restore it exactly.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Send focus into the panel once it's open.
    panelRef.current?.focus();

    // Every opening starts at the top. Rewinding the scroll area also fires its
    // scroll handler, which is what puts the tag back to bare.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    // The whole overlay stays mounted so it can animate both in AND out. When
    // closed it's pushed off-screen and made inert (pointer-events-none), so it
    // never intercepts clicks.
    <div
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      {/*
        Backdrop. Click anywhere on it to close.

        Modelled on JW Anderson's product drawer: instead of darkening the page
        it WASHES it out, with the page's own background colour at 80% and no
        blur. The page behind stays recognisable (you can still see where you
        came from) but drops right back, so the drawer reads as the thing in
        front without the heaviness of a grey dim. bg-bg rather than plain
        white, so the wash is the same warm off-white as the page itself.
      */}
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className={`absolute inset-0 bg-bg/80 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel — bottom sheet on mobile, right drawer on desktop. */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        /* Square corners at every size, like JW Anderson's sheet: a hard edge
           reads as a sheet of paper laid over the page rather than an app card.

           The edge is a single soft shadow, no border line. Same recipe as JW
           Anderson (1px offset, 6px blur, 10% black), just pointed at the edge
           that faces the page: UP on the mobile sheet, LEFT on the desktop
           drawer. Against a washed-out backdrop that's all the separation the
           panel needs; a heavier shadow would look like it's floating. */
        className={`absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col bg-bg shadow-[0_-1px_6px_rgb(0_0_0/0.1)] outline-none transition-transform duration-300 ease-out md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[640px] md:max-w-[92vw] md:shadow-[-1px_0_6px_rgb(0_0_0/0.1)] lg:w-[720px] ${
          wide === "extra"
            ? "lg:w-[calc(100vw-15rem)]"
            : wide
              ? "xl:w-[1000px]"
              : ""
        } ${
          open ? "translate-y-0 md:translate-x-0" : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        {/*
          Close affordance. It FLOATS over the content (absolute) instead of
          living in a header row, because a row in normal flow needs its own
          opaque background, and that reads as a bar cutting across the top of
          the panel while you scroll. Floating it means the content runs
          uninterrupted to the panel's top edge, and the button carries its own
          backdrop only when it needs one.

          Left-aligned, like JW Anderson: it's the first thing you read, at the
          top of the same column as the content, rather than off on its own in
          the far corner. left-4 / md:left-8 plus the p-2 padding and 1px border
          lands the word on the content's own left edge (px-6 / md:px-10), so
          it lines up with the heading beneath it.

          Just the word, in full ink, no "✕": the word is the affordance. And
          kat-mono-sm (12px), up a step from xs (10px). JW Anderson sets theirs
          at 12px, and once it's the only control on the panel and has lost its
          icon, 10px reads like fine print rather than a button.
        */}
        <button
          type="button"
          onClick={onClose}
          className={`kat-mono-sm absolute left-4 top-4 z-10 rounded-[6px] p-2 uppercase tracking-wider text-ink transition-[background-color,border-color,backdrop-filter] duration-200 md:left-8 md:top-5 ${
            scrolled
              ? "border border-border/40 bg-bg/60 backdrop-blur-md hover:bg-bg/80"
              : "border border-transparent hover:bg-surface"
          }`}
        >
          Close
        </button>

        {/* Scrollable content area. Generous padding for the archival feel. The
            top padding clears the floating close tag, so content starts below it
            at rest and only passes under it once you scroll. */}
        <div
          ref={scrollRef}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
          className="grow overflow-y-auto px-6 pb-14 pt-14 md:px-10 md:pt-16"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
