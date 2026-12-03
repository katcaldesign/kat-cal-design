import { Hanken_Grotesk, Rubik } from "next/font/google";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Case } from "../../../lib/work";
import {
  CaseArticle,
  CaseDetails,
  CaseHeader,
  Decision,
  Interaction,
} from "./case-layout";

/*
  ── The colour swatches ──────────────────────────────────────────────────────
  Drawn here from the values in Katie's Steeds Figma file (Brand page, Colours)
  rather than exported as pictures of swatches. A picture of a colour is a
  colour that has been through a PNG and an image resizer; these are the exact
  hex values, sharp at any size, and the label under each one can be read and
  copied.
*/
const RAMPS: { name: string; steps: string[] }[] = [
  {
    name: "Lilac",
    steps: ["#342c4d", "#473d66", "#5b4e80", "#706199", "#8575b2", "#9b89cc", "#b29fe5", "#c9b6ff", "#e1d7ff", "#ede7ff", "#f9f7ff", "#fcfbff"],
  },
  {
    name: "Pink",
    steps: ["#4e0020", "#70002f", "#920741", "#b41356", "#d6246e", "#f83988", "#ff66a6", "#ff93c0", "#ffbfd9", "#ffebf3", "#fff5f9"],
  },
];

/* The status colours before and after Katie redrew them. Before is Claude's
   first set from the build chats; after is the status tokens in Figma. */
const STATUS: { label: string; colours: [string, string][] }[] = [
  { label: "Before", colours: [["Good", "#2B9A66"], ["Warn", "#D97706"], ["Bad", "#DC3E42"]] },
  { label: "After", colours: [["Good", "#06C782"], ["Warn", "#F59A0B"], ["Bad", "#EC1350"]] },
];

/*
  ── The type specimen ────────────────────────────────────────────────────────
  Set live in the app's own faces rather than shown as a picture of the Figma
  board. The board is a tall page of eleven rows; shrunk to a card it put the
  samples at a few pixels high. Live type stays sharp and readable at any
  width, and shows the faces as they actually render.

  Both are on Google Fonts, so next/font self-hosts them, loaded HERE rather
  than in the root layout because this case is the only thing that uses them
  (a font in the layout is preloaded on every page). Only the weights shown.
*/
const rubik = Rubik({ subsets: ["latin"], weight: ["600"], display: "swap" });
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const SPECIMEN: { sample: string; spec: string; className: string; style?: CSSProperties }[] = [
  { sample: "Felt", spec: "Rubik SemiBold 32 · bike name", className: `${rubik.className} text-[32px] leading-[44px]` },
  { sample: "10,106 km", spec: "Rubik SemiBold · total distance", className: `${rubik.className} text-[24px] leading-[32px]` },
  { sample: "Add part", spec: "Hanken SemiBold 17 · nav title", className: `${hanken.className} text-[17px] font-semibold leading-[22px]` },
  { sample: "Connect Strava to import your bikes.", spec: "Hanken Medium 16 · body", className: `${hanken.className} text-[16px] font-medium leading-[24px]` },
  { sample: "PARTS", spec: "Hanken Bold 14 · section label", className: `${hanken.className} text-[14px] font-bold uppercase leading-[20px] tracking-[0.5px]` },
  { sample: "Check soon", spec: "Hanken Bold 14 · wear status", className: `${hanken.className} text-[14px] font-bold leading-[20px]`, style: { color: "#F59A0B" } },
];

function TypeSpecimen() {
  return (
    <div className={`${PANEL} flex flex-col divide-y divide-[#e1dfe6]`}>
      {SPECIMEN.map((s) => (
        <div key={s.spec} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
          <span style={{ color: "#1d1b22", ...s.style }} className={s.className}>
            {s.sample}
          </span>
          <span className="kat-mono-xs text-ink-light">{s.spec}</span>
        </div>
      ))}
    </div>
  );
}

/* The panel the swatches sit on: the app's own lightest lilac background, so
   the colours are seen against the surface they were chosen for. */
const PANEL = "bg-[#fcfbff] p-6";

function BrandRamps() {
  return (
    <div className={`${PANEL} flex flex-col gap-5`}>
      {/*
        The final marks, small, above the colours they're made of: the S app
        icon and the STEEDS wordmark (Katie's SVG, pink 700 on lilac 200).
        Only the finals; the textured and outlined explorations are left out,
        since without their story they read as rejected drafts.
      */}
      <div className="flex items-center gap-4 rounded-[6px] bg-[#e1d7ff] p-4">
        <AppIcon size={40} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/work/steeds-wordmark.svg" alt="STEEDS wordmark" width={400} height={72} className="h-5 w-auto" />
      </div>
      {RAMPS.map((r) => (
        <div key={r.name}>
          <p className="kat-mono-xs uppercase tracking-wider text-ink-mid">{r.name}</p>
          {/* Grid of equal columns rather than fixed squares, so a ramp always
              spans the card at any drawer width. 12 columns fit the longest. */}
          <div className="mt-2 grid grid-cols-12 gap-1">
            {r.steps.map((hex) => (
              <span
                key={hex}
                title={hex}
                style={{ background: hex }}
                className="aspect-square rounded-[3px] ring-1 ring-black/5 ring-inset"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusSwatches() {
  return (
    <div className={`${PANEL} flex flex-col gap-5`}>
      {STATUS.map((row) => (
        <div key={row.label}>
          <p className="kat-mono-xs uppercase tracking-wider text-ink-mid">{row.label}</p>
          <div className="mt-2 grid grid-cols-3 gap-3">
            {row.colours.map(([name, hex]) => (
              <div key={name} className="flex flex-col gap-2">
                <span style={{ background: hex }} className="block h-12 rounded-[4px]" />
                {/* A wear bar in the same colour: the shape the colour
                    actually has to work at in the app, a 6px line. */}
                <span className="block h-1.5 rounded-full bg-[#f5f4f7]">
                  <span style={{ background: hex }} className="block h-full w-3/4 rounded-full" />
                </span>
                <span className="kat-mono-xs text-ink-mid">
                  {name} {hex}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/*
  ── The part icons ───────────────────────────────────────────────────────────
  The seven icons the app actually ships, copied from the Steeds repo
  (assets/icons/part-*.svg) into public/work/steeds-icons/. Each is drawn in
  one ink, so here it's used as a CSS mask and filled with a status colour,
  which is exactly how the app tints them (a tintColor on the image). One row
  per status shows every icon has to read in all three.
*/
const ICONS = ["chain", "cassette", "chainring", "tyre-front", "tyre-rear", "brake-rotor", "other"];
const STATUS_AFTER = STATUS[1].colours;

function PartIcons() {
  return (
    <div className={`${PANEL} flex flex-col gap-4`}>
      {STATUS_AFTER.map(([name, hex]) => (
        <div key={name} className="grid grid-cols-7 gap-2" aria-label={`${name} status`}>
          {ICONS.map((icon) => {
            const url = `url(/work/steeds-icons/${icon}.svg)`;
            return (
              <span
                key={icon}
                role="img"
                aria-label={icon.replace("-", " ")}
                style={{
                  background: hex,
                  maskImage: url,
                  WebkitMaskImage: url,
                  maskSize: "contain",
                  WebkitMaskSize: "contain",
                  maskRepeat: "no-repeat",
                  WebkitMaskRepeat: "no-repeat",
                  maskPosition: "center",
                  WebkitMaskPosition: "center",
                }}
                className="mx-auto block aspect-square w-full max-w-9"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/*
  ── The navigation patterns ──────────────────────────────────────────────────
  Two schematic phones, drawn in the app's tokens, for the rule in the app's
  root layout: short tasks are modal sheets closed by a cross at the top left,
  longer forms are pushed pages with a back chevron, and both keep their main
  action in a footer. Schematic rather than screenshots so the pattern is the
  only thing to look at; the carousel above already shows the real screens.

  Colours: app background lilac 50, grouped background lilac 150, white
  sections, pink 700 for the action, a dim of text/default behind the sheet.
*/
function MiniPhone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex flex-1 flex-col items-center gap-3">
      <div className="relative aspect-[9/17] w-full max-w-44 overflow-hidden rounded-[22px] border-4 border-[#1d1b22] bg-[#fcfbff]">
        {children}
      </div>
      <figcaption className="kat-mono-xs text-center uppercase tracking-wider text-ink-mid">{label}</figcaption>
    </figure>
  );
}

/* Grey lines standing in for content, so the schematic reads as a screen
   without inventing any copy. */
function Lines({ n }: { n: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block h-1.5 rounded-full bg-[#e1dfe6]" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

function Footer() {
  return (
    <div className="absolute inset-x-0 bottom-0 bg-white px-3 pb-4 pt-2">
      <span className="block h-6 rounded-[6px] bg-[#b41356]" />
    </div>
  );
}

function IosPatterns() {
  return (
    <div className={`${PANEL} ${hanken.className} flex gap-4`}>
      <MiniPhone label="Modal sheet">
        {/* The page behind, dimmed, peeking above the sheet. */}
        <div className="absolute inset-0 bg-[#1d1b22]/30" />
        <div className="absolute inset-x-0 bottom-0 top-[9%] rounded-t-[14px] bg-white">
          <div className="flex items-center px-3 pt-3">
            <span aria-hidden className="text-[11px] leading-none text-[#1d1b22]">✕</span>
            <span className="flex-1 pr-3 text-center text-[10px] font-semibold text-[#1d1b22]">Log sealant</span>
          </div>
          <div className="px-3 pt-4">
            <Lines n={4} />
          </div>
          <Footer />
        </div>
      </MiniPhone>

      <MiniPhone label="Pushed screen">
        <div className="flex items-center px-3 pt-4">
          <span aria-hidden className="text-[14px] leading-none text-[#1d1b22]">‹</span>
          <span className="flex-1 pr-3 text-center text-[10px] font-semibold text-[#1d1b22]">Edit bike</span>
        </div>
        <div className="mt-3 flex flex-col gap-2 bg-[#ede7ff] py-2">
          <div className="bg-white px-3 py-2.5">
            <Lines n={2} />
          </div>
          <div className="bg-white px-3 py-2.5">
            <Lines n={3} />
          </div>
        </div>
        <Footer />
      </MiniPhone>
    </div>
  );
}

/*
  Steeds: the case detail, rendered inside the WORK drawer.

  Laid out by case-layout.tsx like every other case, so this file is only the
  words and the visuals.

  No hero for now. Every other case opens on one recording of the whole thing;
  Steeds has none yet, so the carousel cards lead instead. Put a CaseHero back
  above the first CaseDetails once there is a walkthrough to show.

  ── The close-ups ────────────────────────────────────────────────────────────
  The six cards are the Steeds launch carousel (v8), in its order: four clips
  between two stills. Each is 1080 x 1350, so the app sits at one scale across
  the cards. The stills' masters live in assets/work/, the clips in public/work/.

  No captions: every clip carries its own headline and line, so a caption
  underneath only said the same thing twice. The titles are kept as each
  clip's accessible name, in the carousel's own words.
*/
/*
  The app icon: the master in assets/work/ through the image pipeline, cut to
  the iOS icon shape with a corner of about 22% of its size (Apple's squircle
  is a continuous curve, which a CSS radius can only approximate; at these
  sizes the difference is a pixel).
*/
function AppIcon({ size = 64 }: { size?: number }) {
  return (
    <Image
      src="/work/steeds-app-icon.png"
      alt="The Steeds app icon: a pink S on lilac"
      width={size}
      height={size}
      sizes={`${size}px`}
      style={{ width: size, height: size, borderRadius: size * 0.225 }}
      className="block shrink-0 ring-1 ring-black/5"
    />
  );
}

/*
  The App Store link. Apple's regionless form of the listing, so it opens in
  each visitor's own store rather than always the UK one, and a shorter URL
  makes a smaller, easier-to-scan code.
*/
const APP_STORE = "https://apps.apple.com/app/id6826615776";

/*
  A QR code to the listing, with the same link in words beneath.

  The code is for someone reading on a laptop with their phone to hand. On a
  phone it's useless (you can't scan your own screen), so the text link is
  there for them, and the whole block is one link either way.

  The code is a static SVG in public/work/, made once from the URL above by a
  small script and checked by scanning it back with macOS's QR reader. The URL
  never changes, so there is no reason to generate it in the browser or pull
  in a package to draw it. If the URL ever does change, the SVG has to be
  remade to match.

  A plain <img>, not next/image: the image pipeline resizes photos, and an SVG
  has nothing to resize. It is black on white, at a size where each module is
  about 3px, so any phone camera reads it from across a desk.
*/
function AppStoreQr() {
  return (
    <a
      href={APP_STORE}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex flex-col gap-3"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/work/steeds-app-store-qr.svg"
        alt=""
        width={96}
        height={96}
        className="h-24 w-24 rounded-[4px] border border-border"
      />
      <span className="kat-body-md text-ink-dark underline underline-offset-4 transition-colors group-hover:text-ink">
        Download on the App Store
      </span>
    </a>
  );
}

export default function SteedsCase({ c }: { c: Case }) {
  return (
    <CaseArticle>
      <CaseHeader
        c={c}
        tools="Figma, Expo (React Native), Strava API"
        context="Side project"
        icon={<AppIcon />}
        aside={<AppStoreQr />}
      >
        Steeds is an iOS app for cyclists. It tracks wear on every part of a bike using the
        rides you already log on Strava, and nudges you when a part needs checking or
        replacing. Designed and built solo, from first sketch to App Store.
      </CaseHeader>

      <CaseDetails>
        <Interaction
          src="/work/steeds-intro.png"
          still
          width={1080}
          height={1350}
          title="Your chain is eating your drivetrain"
        />
        <Interaction
          src="/work/steeds-add-part.mp4"
          width={1080}
          height={1350}
          title="Add parts in seconds"
        />
        <Interaction
          src="/work/steeds-reminder.mp4"
          width={1080}
          height={1350}
          title="Know before it’s worn"
        />
        <Interaction
          src="/work/steeds-chain-check.mp4"
          width={1080}
          height={1350}
          title="Log your chain checks"
        />
        <Interaction
          src="/work/steeds-sealant.mp4"
          width={1080}
          height={1350}
          title="Never run dry on sealant"
        />
        <Interaction
          src="/work/steeds-gearing.png"
          still
          width={1080}
          height={1350}
          title="Know your gear range"
        />
      </CaseDetails>

      {/*
        Design decisions. The reasoning is Katie's, from her Steeds build chats
        and her notes on this case. Every visual is drawn here from the app's
        own tokens, fonts and icon files, so nothing is a screenshot of Figma.

        Masonry, because the visuals are different heights by nature (a type
        scale is tall, a row of swatches is short). On a strict grid each row
        waited for its tallest card and left holes under the rest.
      */}
      <CaseDetails label="Design decisions" masonry>
        <Decision title="Type" visual={<TypeSpecimen />}>
          Hanken Grotesk is a clean grotesque with more personality than SF Pro, used for all body
          and UI text. Rubik is a sans serif with slightly rounded corners and heavy weights, used
          for the logo and for the bike name and total distance, the most personal data in the
          app.
        </Decision>

        <Decision title="Brand colour" visual={<BrandRamps />}>
          Dark pink on lilac. Primitive colour scales feed semantic tokens (text, background,
          action, status), defined the same way in Figma and in the app&rsquo;s theme file.
        </Decision>

        <Decision title="Status colours" visual={<StatusSwatches />}>
          The first set was utilitarian: stock traffic-light colours, toned down. Next to a
          saturated pink and lilac they went muddy and generic, like warnings borrowed from another
          app. The redraw matches the brand&rsquo;s saturation.
        </Decision>

        <Decision title="Native iOS patterns" visual={<IosPatterns />}>
          Short tasks open as modal sheets with a close button. Longer forms are pushed screens
          with a back button. Both have the primary action in a fixed footer. Navigation uses the
          native iOS tab bar and SF Symbols.
        </Decision>

        <Decision title="Part icons" visual={<PartIcons />}>
          Seven part icons on a 24px grid, each in one colour so the app can tint it by wear
          status. A cassette needs much more detail than a tyre, so the challenge was keeping them
          consistent as a set.
        </Decision>
      </CaseDetails>
    </CaseArticle>
  );
}
