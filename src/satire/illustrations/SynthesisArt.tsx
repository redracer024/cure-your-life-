// Plates for the selected Annotated Edition.
//
// One drawing language for the whole book: brush-ink caricature rather than
// engraved diagram. Solid ink masses, a wobbly contour, cream knockouts, one
// vermilion accent per plate, and a face that has opinions. Every plate is
// drawn for ONE chapter and is never used as a house ornament elsewhere.
//
// Decorative by contract: each svg is aria-hidden, and the surrounding figure
// carries an ordinary caption. Nothing here reads data, scores a reader, or
// pretends to be recovered artwork from the book.

import React from 'react';

type PlateProps = React.SVGProps<SVGSVGElement>;

/**
 * Chapter 6 — the parcel, the strings, and the bar that is working them.
 * The puppeteer is above the top edge of the plate, holding a control cross
 * that the page never shows; the receipt is already out and already itemised.
 */
export const ParcelPlate: React.FC<PlateProps> = (props) => (
  <svg {...props} viewBox="0 0 440 330" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {/* the control cross, in the hand of whoever is above the page */}
      <path d="M96 30h246" strokeWidth="15" stroke="currentColor" />
      <path d="M219 0v32" strokeWidth="13" stroke="currentColor" />
      <path d="M104 26h230" stroke="var(--syn-paper)" strokeWidth="1.6" opacity="0.18" />
      {[124, 219, 314].map((x) => (
        <circle key={x} cx={x} cy={30} r="3" fill="var(--syn-paper)" stroke="none" opacity="0.85" />
      ))}

      {/* two strings pulled tight; one not yet attached to anything */}
      <path d="M124 34c2 30 12 56 30 74" strokeWidth="2.2" />
      <path d="M219 34v62" strokeWidth="2.2" />
      <path d="M314 34c-20 24-26 54-16 82" strokeWidth="2.2" opacity="0.9" />
      <path d="M124 34c-30 26-34 62-10 84" strokeWidth="1.6" strokeDasharray="2 6" opacity="0.45" />

      <g transform="rotate(-3.5 214 196)">
        {/* the parcel, hanging */}
        <path d="M118 130 148 100h132l30 30Z" fill="currentColor" />
        <path d="M130 130h168v128H130Z" fill="currentColor" />

        {/* ribbon, knocked out of the ink */}
        <path d="M206 100h16v158h-16Z" fill="var(--syn-paper)" />
        <path d="M130 194h168v16H130Z" fill="var(--syn-paper)" />
        <path d="M206 100v158M222 100v158" strokeWidth="1" opacity="0.26" />
        <path d="M130 194h168M130 210h168" strokeWidth="1" opacity="0.26" />
        <path d="M148 100 118 130M280 100l30 30" stroke="var(--syn-paper)" strokeWidth="2" opacity="0.4" />

        {/* the bow, tied by someone with time and a grievance */}
        <path d="M214 112c-8-20-25-25-35-16-9 8-2 22 12 24 9 1 17-1 23-8Z" fill="var(--syn-paper)" />
        <path d="M214 112c8-20 25-25 35-16 9 8 2 22-12 24-9 1-17-1-23-8Z" fill="var(--syn-paper)" />
        <path d="M214 112c-4 10-1 17 6 22M214 112c4 10 1 17-6 22" strokeWidth="2.4" />
        <path d="M214 116c10 12 16 25 17 39M214 116c-8 11-11 24-9 37" stroke="var(--syn-paper)" strokeWidth="4" />
        <circle cx="214" cy="112" r="4" fill="currentColor" stroke="none" />
      </g>

      {/* the receipt, tied on and already itemised */}
      <path d="M232 116c14 8 24 18 30 30" strokeWidth="1.6" opacity="0.7" />
      <g transform="rotate(10 302 196)">
        <path d="M272 144h64v104l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6Z" fill="var(--syn-paper)" />
        <circle cx="304" cy="156" r="4" stroke="currentColor" strokeWidth="2" fill="var(--syn-paper)" />
        <path d="M284 174h42M284 188h36M284 202h42" strokeWidth="2" opacity="0.5" />
        <path d="M284 222h24" stroke="var(--syn-accent)" strokeWidth="5" />
        <path d="M304 144v98" strokeWidth="1" opacity="0.14" />
      </g>

      {/* the floor the parcel is not touching */}
      <path d="M56 296h330" strokeWidth="6" opacity="0.14" />
      <path d="M120 308h178" strokeWidth="3" opacity="0.1" />
      <path d="M150 288h60M250 288h72" strokeWidth="2" opacity="0.12" />
    </g>
  </svg>
);

/**
 * Chapter 7 — the room after the invitation was declined. The window is doing
 * all the talking.
 */
export const RoomPlate: React.FC<PlateProps> = (props) => (
  <svg {...props} viewBox="0 0 440 330" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {/* the party, outside */}
      <rect x="270" y="34" width="150" height="186" fill="var(--syn-glow)" />
      <rect x="270" y="34" width="150" height="186" strokeWidth="5" />
      <path d="M345 34v186M270 128h150" strokeWidth="4" />
      <path d="M344 34v186M270 127h150" stroke="var(--syn-paper)" strokeWidth="1.4" opacity="0.5" />

      {/* the crowd in the lower panes: one silhouette, a lot of arms, no faces */}
      <defs>
        <clipPath id="syn-window-panes">
          <rect x="273" y="37" width="144" height="180" />
        </clipPath>
      </defs>
      <g clipPath="url(#syn-window-panes)">
        <path
          d="M270 206c9-8 14-18 23-18 9 0 11 11 20 10s12-15 21-15 13 12 21 11 12-13 21-13 14 11 22 11 15-5 22 0v30H270Z"
          fill="currentColor"
          stroke="none"
        />
        <g stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path d="M293 194l-8-24M303 194l10-22M364 190l-7-26M374 192l12-22M399 196l4-20" />
        </g>
      </g>

      {/* confetti and noise */}
      <g stroke="var(--syn-accent)" strokeWidth="2.6">
        <path d="M286 54l7 6M316 58l6-8M356 48l7 5M390 58l8-6M402 122l7 5M300 148l6 5" />
      </g>
      <path d="M252 92c-13 10-13 32 0 42M242 84c-19 14-19 48 0 62" strokeWidth="2.2" opacity="0.5" />

      {/* the sofa, printed in a grey wash so the sitter's silhouette reads */}
      <path d="M16 208c0-12 9-20 21-20h188c12 0 21 8 21 20v36H16Z" fill="currentColor" fillOpacity="0.22" />
      <path d="M6 244h240v24H6Z" fill="currentColor" fillOpacity="0.22" />
      <path d="M16 208c0-12 9-20 21-20h188c12 0 21 8 21 20v36H16Z" strokeWidth="2.6" />
      <path d="M6 244h240v24H6Z" strokeWidth="2.6" />
      <path d="M24 268v20M226 268v20" strokeWidth="7" />
      <path d="M48 218c22-8 56-8 78 0" strokeWidth="1.8" opacity="0.35" />

      {/* the sitter: back to the room, shoulders down, arms folded */}
      <path d="M140 176c0-8 4-12 8-12s8 4 8 12v12h-16Z" fill="currentColor" stroke="none" />
      <circle cx="148" cy="148" r="23" fill="currentColor" stroke="none" />
      <path d="M112 246c-2-44 13-74 36-74s38 30 36 74Z" fill="currentColor" />
      <path d="M122 214c16-6 36-6 52 1" stroke="var(--syn-paper)" strokeWidth="9" opacity="0.92" />
      <path d="M174 215c5-1 8-4 9-8" stroke="var(--syn-paper)" strokeWidth="3" opacity="0.45" />
      <path d="M134 186c9-3 20-3 28 1" stroke="var(--syn-paper)" strokeWidth="2" opacity="0.2" />

      {/* the mug, and the phone set down face-first */}
      <path d="M42 224h28v20H42Z" fill="var(--syn-paper)" strokeWidth="2.4" />
      <path d="M70 228c8 0 8 11 0 11" strokeWidth="2.6" />
      <path d="M49 216c4-7 0-11 4-17M58 216c4-7 0-11 4-17" strokeWidth="1.8" opacity="0.4" />
      <path d="M194 236h40v8h-40Z" fill="var(--syn-paper)" />
      <path d="M200 240h16" stroke="currentColor" strokeWidth="1.6" opacity="0.45" />

      {/* floor */}
      <path d="M2 298h436" strokeWidth="2" opacity="0.3" />
      <path d="M70 306h130M250 306h96" strokeWidth="2" opacity="0.12" />
    </g>
  </svg>
);

/**
 * Chapter 13 — Ledger, wearing forty hours of work and reviewing it in one
 * movement. Profile, because the joke is the look away from the person who
 * made the sweater.
 */
export const LedgerPlate: React.FC<PlateProps> = (props) => (
  <svg {...props} viewBox="0 0 440 340" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {/* the sofa he selected himself, behind him */}
      <path d="M14 300h412v40H14Z" fill="currentColor" />
      <path d="M22 300c0-10 7-16 17-16h362c10 0 17 6 17 16" fill="currentColor" />
      <path d="M46 312h110M176 312h78" stroke="var(--syn-paper)" strokeWidth="2" opacity="0.22" />
      <path d="M140 296v10M258 296v10" strokeWidth="2.4" opacity="0.4" />

      {/* the tail, hairless and unimpressed */}
      <path d="M152 258c-28 2-50-4-64-16-9-8-10-20-2-26 8-6 18-1 19 8 1 8-6 12-12 9" strokeWidth="9" />
      <path d="M110 232c7-5 15-4 20 2M98 226c6-4 12-3 16 2" stroke="var(--syn-paper)" strokeWidth="1.6" opacity="0.45" />

      {/* back paw, stepping away */}
      <path d="M112 276c0-8 6-13 14-13h12c6 0 10 4 10 10v9h-36Z" fill="var(--syn-paper)" />
      <path d="M120 280v5M128 280v5M136 280v5" strokeWidth="1.8" opacity="0.6" />
      <path d="M100 270H88M104 280H88M108 290H96" strokeWidth="2" opacity="0.4" />

      {/* hind paw, planted */}
      <path d="M172 282c-2-9 5-15 14-15h16c8 0 14 6 14 14v9h-44Z" fill="var(--syn-paper)" />
      <path d="M182 280v5M192 280v5M202 280v5" strokeWidth="1.8" opacity="0.6" />

      {/* the sweater: forty hours of it */}
      <path
        d="M148 182c-20 22-30 58-28 92l28 8 12-30 2 28h70l2-28 12 30 28-8c2-34-8-70-28-92-32-14-66-14-98 0Z"
        fill="currentColor"
      />
      <path d="M190 168c10-6 22-9 34-9s24 3 34 9" stroke="var(--syn-paper)" strokeWidth="8" />
      <path d="M194 164c10-4 20-6 30-6s20 2 30 6" stroke="var(--syn-paper)" strokeWidth="1.4" opacity="0.5" />
      <path d="M194 170v8M202 168v10M210 167v11M218 167v11M226 167v11M234 168v10M242 170v8" stroke="var(--syn-paper)" strokeWidth="1.5" opacity="0.55" />

      <path d="M124 274h96" stroke="var(--syn-paper)" strokeWidth="4" />
      <path d="M128 280v6M136 280v6M144 280v6M152 280v6M160 280v6M168 280v6M176 280v6M184 280v6M192 280v6M200 280v6M208 280v6M216 280v6" stroke="var(--syn-paper)" strokeWidth="1.4" opacity="0.55" />
      <path d="M136 192v18M146 200v20M156 194v16M198 196v20M208 192v16M218 200v18M228 194v14" stroke="var(--syn-paper)" strokeWidth="1.5" opacity="0.3" />

      {/* the sleeve that is longer than the paw */}
      <path d="M248 194c16 1 27 11 30 27l10 50-30 6-16-58Z" fill="currentColor" />
      <path d="M256 200c13 3 22 12 25 25" stroke="var(--syn-paper)" strokeWidth="2" opacity="0.45" />
      <path d="M262 274c11 0 19 6 21 15l-35 4c0-11 5-19 14-19Z" fill="var(--syn-paper)" />
      <path d="M264 282v7M255 282v7" strokeWidth="1.8" opacity="0.6" />
      <path d="M268 212c5 3 8 8 9 14" strokeWidth="1.6" opacity="0.35" />

      {/* the hole and the yarn */}
      <path d="M196 228c6-6 16-4 18 3 2 7-4 13-11 12-8-1-12-9-7-15Z" fill="var(--syn-paper)" />
      <path d="M200 232c4-3 9-1 10 3" stroke="var(--syn-accent)" strokeWidth="3" />
      <path d="M206 234c24 10 56 30 82 54" stroke="var(--syn-accent)" strokeWidth="3.4" />
      <path d="M208 236c18 18 34 38 46 56" stroke="var(--syn-accent)" strokeWidth="2" opacity="0.5" />
      <path d="M290 288c12 3 17 12 11 19-5 6-14 2-12-6" stroke="var(--syn-accent)" strokeWidth="3" />
      <path d="M296 300c-8 6-18 4-22-4" stroke="var(--syn-accent)" strokeWidth="2" opacity="0.6" />

      {/* the neck and the head, in profile */}
      <path d="M226 140c10 8 26 10 38 4v32c-12 6-26 4-38-4Z" fill="var(--syn-paper)" />
      <path d="M232 150c8 5 16 6 24 4M232 160c8 5 15 5 22 3" strokeWidth="1.6" opacity="0.45" />

      {/* ears, behind the head */}
      <path d="M222 88 210 38l48 30Z" fill="currentColor" />
      <path d="M262 74 288 34l8 52Z" fill="currentColor" />
      <path d="M220 52l20 24M282 46l-12 30" stroke="var(--syn-paper)" strokeWidth="2" opacity="0.35" />

      <path
        d="M218 108c-4-20 8-34 26-36 14-2 26 3 36 13l16 16-12 4 5 8-19 6c-2 12-14 20-28 18-13-2-22-12-22-29Z"
        fill="var(--syn-paper)"
      />
      {/* nose, eye, wrinkles */}
      <path d="M300 118l10 5-9 5Z" fill="currentColor" strokeWidth="2" />
      <path d="M264 106c5-4 11-4 16 0-5 4-11 4-16 0Z" fill="currentColor" />
      <circle cx="274" cy="105" r="1" fill="var(--syn-paper)" stroke="none" />
      <path d="M234 92c7-4 14-3 19 2M228 102c6-3 11-2 15 1M236 132c6-3 12-2 16 1" strokeWidth="1.8" opacity="0.55" />
      <path d="M304 130c-5 4-10 4-14 1" strokeWidth="2.2" />
      <circle cx="290" cy="130" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="296" cy="134" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="286" cy="136" r="0.9" fill="currentColor" stroke="none" />
    </g>
  </svg>
);

/** The section ornament: a printed house curtain, used once per chapter. */
export const CurtainRule: React.FC<PlateProps> = (props) => (
  <svg {...props} viewBox="0 0 600 26" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.2">
      <path d="M0 25h600" />
      <path d="M0 5h600" />
      {Array.from({ length: 25 }, (_, index) => {
        const x = index * 24;
        return <path key={x} d={`M${x} 5c0 8 6 13 12 13s12-5 12-13`} opacity="0.8" />;
      })}
      <path d="M6 5v6M24 5v6M594 5v6M576 5v6" opacity="0.5" />
    </g>
  </svg>
);

export default ParcelPlate;
