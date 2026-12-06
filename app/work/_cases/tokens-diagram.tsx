import { Spectral } from "next/font/google";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/*
  Tokens diagram: the Ffern sign-in screen with the semantic token behind each
  part pointed out. Rebuilt in code from Katie's Figma ("Semantic labels v3")
  so it's sharp at any size, rather than a flat image.

  ── How it's built ────────────────────────────────────────────────────────────
  Everything is laid out at the design's own size, 1075 × 662 px, using the
  pixel positions from the Figma file. Then the whole canvas is scaled down to
  fit its column (a CSS transform, worked out by measuring the column).

  Why scale it, when the source of truth map reflows instead? Because this is
  a picture of a phone screen with labels pinned to exact spots on it. If it
  reflowed, the arrows would miss what they point at. Scaling keeps every
  arrow on target, and because it's real text and shapes rather than pixels,
  it stays crisp at any scale, which an image doesn't.

  It does have a floor: below 55% the screen's 12px text would shrink past
  readable, so at that point it stops shrinking and scrolls sideways instead.

  ── Fonts ─────────────────────────────────────────────────────────────────────
  The heading uses Spectral, the real font (free, via Google Fonts). The rest
  of Ffern's screen is set in Covik Sans, which is Ffern's licensed font and
  can't be hosted on a personal site, so Geist (the site's own sans) stands in.
  Token names use the site's code font in place of the design's CommitMono.
*/

const spectral = Spectral({ subsets: ["latin"], weight: "400", display: "swap" });

/* The canvas, cropped from the Figma section to the area the labels use. */
const W = 1075;
const H = 662;
const MIN_SCALE = 0.55;

/* Token colours, as named in Ffern's system. Hex rather than the site's own
   tokens: these are FFERN's values, being shown, not this site's palette. */
const T = {
  backgroundLight: "#fcfbf7",
  textDefault: "#382b1f",
  textDark: "#59524a",
  textLight: "#a0907e",
  successLight: "#ebf4e4",
  successMid: "#bdd3b1",
  successDark: "#134417",
  borderDefault: "#efe7da",
  borderFocus: "#cdbca7",
  inputBackground: "#ffffff",
  linkTerracotta: "#b35f32",
};

/*
  The labels. `edge` is where the label's inner edge sits (its right edge on
  the left side, its left edge on the right side), so each one's width can
  come from its own words while its arrow still starts from a fixed point.
  `y` is the label's top. Positions are from the Figma file, less the crop.
*/
const LEFT_EDGE = 273;
const RIGHT_EDGE = 819;
const LABELS: { name: string; colour: string; side: "left" | "right"; y: number }[] = [
  { name: "background.light", colour: T.backgroundLight, side: "left", y: 97 },
  { name: "text.default", colour: T.textDefault, side: "left", y: 185 },
  { name: "feedback.success.light", colour: T.successLight, side: "left", y: 281 },
  { name: "feedback.success.mid", colour: T.successMid, side: "left", y: 321 },
  { name: "input field.border.default", colour: T.borderDefault, side: "left", y: 375 },
  { name: "text.dark", colour: T.textDark, side: "left", y: 477.9 },
  { name: "text.light", colour: T.textLight, side: "right", y: 242 },
  { name: "feedback.success.dark", colour: T.successDark, side: "right", y: 303 },
  { name: "input field.border.focus", colour: T.borderFocus, side: "right", y: 367 },
  { name: "input field.background", colour: T.inputBackground, side: "right", y: 413 },
  { name: "text.link.terracotta", colour: T.linkTerracotta, side: "right", y: 507.9 },
];

/*
  Connectors, as points from the label to the arrowhead. Most are one
  straight run; three turn a corner to reach text that sits below the label
  line. The arrowhead goes on the last point, facing along the last run.
*/
const CONNECTORS: [number, number][][] = [
  [[273, 114], [345, 114]], // background.light → the screen's background
  [[273, 202], [459, 202]], // text.default → "Member sign in"
  [[273, 298], [379, 298]], // success.light → the success box fill
  [[273, 338], [379, 338]], // success.mid → its border
  [[273, 392], [386, 392]], // border.default → a passcode box
  [[273, 494.9], [428.8, 494.9], [428.8, 453]], // text.dark → helper text
  [[819, 259], [650.5, 259]], // text.light → "Email"
  [[819, 320], [607, 320]], // success.dark → "PASSCODE SENT"
  [[819, 384], [701.7, 384]], // border.focus → the active passcode box
  [[819, 430], [682.1, 430], [682.1, 404.8]], // input.background → its fill
  [[819, 524.9], [561.7, 524.9], [561.7, 477.9]], // link.terracotta → the link
];

/* An open chevron, tip at the end point, facing along the final run. */
function arrowhead([x1, y1]: [number, number], [x2, y2]: [number, number]) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const s = 5;
  const p = (da: number) => `${x2 - s * Math.cos(a + da)} ${y2 - s * Math.sin(a + da)}`;
  return `M${p(0.6)} L${x2} ${y2} L${p(-0.6)}`;
}

/* A token label: a white pill, a swatch of the token's colour, its name. */
function Label({ name, colour, side, y }: (typeof LABELS)[number]) {
  const pos: CSSProperties =
    side === "left" ? { right: W - LEFT_EDGE, top: y } : { left: RIGHT_EDGE, top: y };
  return (
    <div
      className="absolute flex h-[34px] items-center gap-2 rounded-full border border-[#e6dfd3] bg-white py-1.5 pr-3 pl-2 shadow-[0_2px_6px_rgb(56_43_31/0.08)]"
      style={pos}
    >
      {/* A hairline on every swatch, so the near-white ones (background.light,
          input field.background) still read as a colour, not a hole. */}
      <span
        className="size-3.5 shrink-0 rounded-full border border-[#e6dfd3]"
        style={{ background: colour }}
      />
      <span className="font-code text-[14px] leading-5 whitespace-nowrap text-[#382b1f]">{name}</span>
    </div>
  );
}

/* One passcode digit box. The last one carries the focus border. */
function Digit({ focus = false }: { focus?: boolean }) {
  return (
    <span
      className="flex size-11 items-center justify-center rounded-[4px] border text-[16px] leading-5 font-medium"
      style={{
        background: T.inputBackground,
        borderColor: focus ? T.borderFocus : T.borderDefault,
        color: T.textDefault,
      }}
    >
      1
    </span>
  );
}

/* The sign-in screen itself, at its true 402 × 642 size. */
function SignInScreen() {
  return (
    <div
      className="absolute flex flex-col font-sans tracking-[0.25px]"
      style={{ left: 345, top: 10, width: 402, height: 642, background: T.backgroundLight }}
    >
      {/* Announcement bar */}
      <div
        className="flex h-10 shrink-0 items-center justify-center border-b text-[14px] leading-5"
        style={{ borderColor: T.borderDefault, color: T.linkTerracotta }}
      >
        Free delivery &amp; free returns
      </div>

      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between px-5" style={{ color: T.textDefault }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a tiny fixed-size
            vector, exported from the design; next/image would add nothing. */}
        <img src="/work/tokens/ffern-logo.svg" alt="" width={56} height={18} />
        <div className="flex items-center gap-3">
          <span className="text-[14px] leading-5">Basket [3]</span>
          <span className="p-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/work/tokens/menu.svg" alt="" width={20} height={20} />
          </span>
        </div>
      </div>

      {/* Sign-in card */}
      <div className="px-5 py-[60px]">
        <div className="flex flex-col items-center gap-5 rounded-[6px] p-5" style={{ background: T.backgroundLight }}>
          <p
            className={`${spectral.className} text-[24px] leading-8 tracking-[-0.5px]`}
            style={{ color: T.textDefault }}
          >
            Member sign in
          </p>

          <div className="flex w-full flex-col gap-3">
            {/* Mobile / Email segmented control */}
            <div className="relative flex gap-0.5 rounded-[4px] bg-[#f0ede2] p-0.5 shadow-[inset_0_1px_3px_rgb(87_73_55/0.1)]">
              <span
                className="flex flex-1 items-center justify-center rounded-[4px] py-[9px] text-[14px] leading-5 font-medium shadow-[0_3px_8px_rgb(87_73_55/0.07),0_1px_2px_rgb(87_73_55/0.16),inset_0_1px_1px_rgb(255_255_255/0.9)]"
                style={{ background: T.backgroundLight, color: T.textDefault }}
              >
                Mobile
              </span>
              <span
                className="flex flex-1 items-center justify-center py-[9px] text-[14px] leading-5"
                style={{ color: T.textLight }}
              >
                Email
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {/* In the product this box covers the phone number field once a
                  code is sent. Only the box shows here, so it stands alone. */}
              <div
                className="flex h-14 items-center justify-center rounded-[4px] border text-[14px] leading-[1.5]"
                style={{ background: T.successLight, borderColor: T.successMid, color: T.successDark }}
              >
                PASSCODE SENT
              </div>

              {/* Passcode boxes, three, a dot, three */}
              <div className="flex items-center justify-center gap-1 p-1">
                <Digit />
                <Digit />
                <Digit />
                <span className="w-5 text-center text-[14px] leading-5" style={{ color: T.textDefault }}>
                  ·
                </span>
                <Digit />
                <Digit />
                <Digit focus />
              </div>

              <div className="flex flex-col gap-1 text-center text-[12px] leading-[18px]">
                <p style={{ color: T.textDark }}>Enter the one-time passcode sent to +447584869459.</p>
                <p style={{ color: T.linkTerracotta }}>Enter a new number or email.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/*
  Fits the fixed canvas to whatever width it's given. A ResizeObserver
  watches the column and works out the scale, so it follows the drawer as it
  opens or the window is resized. Hidden until that first measurement, so it
  never flashes at full size; the space is held by aspect-ratio meanwhile, so
  nothing below it jumps.
*/
function Fit({ children, label }: { children: ReactNode; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(Math.max(MIN_SCALE, Math.min(1, entry.contentRect.width / W)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /*
    When it's cropped (a phone), start with the sign-in screen in the middle
    of the view rather than the left-hand labels, so the first thing you see
    is the screen the labels are about. 546 is the screen's centre on the
    canvas (its left, 345, plus half its 402 width).
  */
  const centred = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || scale === null || centred.current) return;
    if (el.scrollWidth > el.clientWidth) el.scrollLeft = 546 * scale - el.clientWidth / 2;
    centred.current = true;
  }, [scale]);

  const s = scale ?? 1;
  return (
    <div ref={box} className="overflow-x-auto" role="img" aria-label={label} tabIndex={0}>
      <div
        className="relative"
        style={{
          width: W * s,
          height: H * s,
          visibility: scale === null ? "hidden" : undefined,
          ...(scale === null ? { width: "100%", height: "auto", aspectRatio: `${W} / ${H}` } : {}),
        }}
      >
        <div
          aria-hidden
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: W, height: H, transform: `scale(${s})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default function TokensDiagram({ label }: { label: string }) {
  return (
    <Fit label={label}>
      <SignInScreen />
      <svg className="absolute inset-0 overflow-visible" width={W} height={H} fill="none">
        {CONNECTORS.map((pts, i) => {
          const last = pts[pts.length - 1];
          const before = pts[pts.length - 2];
          return (
            <g key={i} stroke={T.borderFocus} strokeWidth="1">
              <polyline points={pts.map((p) => p.join(",")).join(" ")} />
              <path d={arrowhead(before, last)} />
            </g>
          );
        })}
      </svg>
      {LABELS.map((l) => (
        <Label key={l.name} {...l} />
      ))}
    </Fit>
  );
}
