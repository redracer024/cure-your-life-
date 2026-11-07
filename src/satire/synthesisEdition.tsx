// The edition's chapter file.
//
// One entry per chapter, keyed by the manuscript's own cross-book card key —
// `s:c6`, `s:c8`, `s:c14` in the approved edition. The key is the chapter's
// NUMBER, and the number moved when the edition changed, so every entry here is
// pinned to its subject: chapter 6 is still the hidden strings, chapter 8 is
// still boundaries, chapter 14 is still the cat. The rules that keep this
// honest:
//
//   • If a chapter has no entry, the reader prints no plate, no note, no
//     balloon and no artifact. It is set plain rather than filled with generic
//     jokes borrowed from another chapter.
//   • Every note, caption, argument and artifact here is written for the
//     chapter it is attached to. Nothing is reused across chapters.
//   • Balloons contain the manuscript's own quoted line, character for
//     character. The shape is editorial; the words are not.
//   • Artifacts use only facts the chapter states (forty hours, expensive
//     yarn, 2:13 a.m., one hole). No new numbers are invented.
//
// The prose itself never passes through this file.

import React, { type ReactNode } from 'react';
import { LedgerPlate, ParcelPlate, RoomPlate } from './illustrations/SynthesisArt';

export interface EditionInsert {
  /** The manuscript block this artifact is printed after. */
  after: RegExp;
  node: ReactNode;
}

export interface EditionNote {
  after: RegExp;
  body: string;
  /** Interface label for the kind of editorial voice. */
  kind?: string;
}

export interface ChapterEdition {
  key: string;
  /** The edition's one-sentence argument, printed under the deck. */
  argument: string;
  plate: React.FC<React.SVGProps<SVGSVGElement>>;
  plateCaption: string;
  openingArtifact?: ReactNode;
  notes: EditionNote[];
  /** Full quoted lines that are set as balloons instead of quiet quotes. */
  balloons: string[];
  inserts: EditionInsert[];
  colophon: string;
}

/** Quotes are typographic in the manuscript; compare them as plain text. */
export function normalizeQuotes(text: string): string {
  return text
    .replace(/[“”"]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function SacrificeDial() {
  return (
    <figure className="sat-syn__dial">
      <figcaption className="sat-syn__dial-head">
        <span>The Sacrifice Gauge</span>
        <span>fig. VI</span>
      </figcaption>
      <div className="sat-syn__dial-face">
        <svg viewBox="0 0 300 132" fill="none" aria-hidden="true">
          <path d="M18 118a132 132 0 0 1 264 0" stroke="currentColor" strokeWidth="2.2" />
          <path d="M32 118a118 118 0 0 1 236 0" stroke="currentColor" strokeWidth="1" opacity="0.4" />
          {Array.from({ length: 13 }, (_, index) => {
            const angle = Math.PI - (index / 12) * Math.PI;
            const outer = 132;
            const inner = index % 3 === 0 ? 116 : 124;
            const x1 = 150 + Math.cos(angle) * inner;
            const y1 = 118 - Math.sin(angle) * inner;
            const x2 = 150 + Math.cos(angle) * outer;
            const y2 = 118 - Math.sin(angle) * outer;
            return (
              <path
                key={index}
                d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`}
                stroke="currentColor"
                strokeWidth={index % 3 === 0 ? 2.4 : 1.1}
                opacity={index % 3 === 0 ? 0.85 : 0.45}
              />
            );
          })}
          <path d="M150 118 226 58" stroke="var(--syn-accent)" strokeWidth="2.6" />
          <circle cx="150" cy="118" r="5.5" fill="currentColor" />
          <circle cx="226" cy="58" r="3.2" fill="var(--syn-accent)" />
        </svg>
        <div className="sat-syn__dial-zones" aria-hidden="true">
          <span>Gift</span>
          <span>Loan</span>
          <span>Invoice</span>
          <span>Collection</span>
        </div>
      </div>
      <p className="sat-syn__dial-note">
        An estimate printed with the plate. The needle is drawn, not measured, and it is not about you.
      </p>
    </figure>
  );
}

function TreasonStamp() {
  return (
    <div className="sat-syn__stamp-block">
      <span className="sat-syn__insert-label">The edition's stamp</span>
      <div className="sat-syn__stamp" role="img" aria-label="A rubber stamp reading: treason, confirmed">
        <span>Treason</span>
        <span>confirmed</span>
      </div>
    </div>
  );
}

function SweaterInvoice() {
  return (
    <figure className="sat-syn__invoice">
      <p className="sat-syn__insert-label">The edition's invoice</p>
      <p className="sat-syn__invoice-title">Work order · hand-knit sphynx sweater</p>
      <dl className="sat-syn__invoice-lines">
        <div>
          <dt>Labour</dt>
          <dd>40 hours</dd>
        </div>
        <div>
          <dt>Yarn</dt>
          <dd>expensive</dd>
        </div>
        <div>
          <dt>Finished</dt>
          <dd>2:13 a.m.</dd>
        </div>
        <div>
          <dt>Fit</dt>
          <dd>backward</dd>
        </div>
        <div>
          <dt>Wear</dt>
          <dd>one hole</dd>
        </div>
      </dl>
      <p className="sat-syn__invoice-total">
        <span>Payment received</span>
        <strong>none</strong>
      </p>
      <p className="sat-syn__invoice-sign">— Ledger, no comment</p>
    </figure>
  );
}

const CHAPTERS: ChapterEdition[] = [
  {
    key: 's:c6',
    argument: 'A gift is a loan that has learned to arrive early.',
    plate: ParcelPlate,
    plateCaption:
      'Plate VI — the parcel, the strings, and the bar that is working them. Whoever is holding it is off the page. The receipt is already out.',
    openingArtifact: <SacrificeDial />,
    notes: [
      {
        after: /^Sometimes the giving is genuinely generous/,
        body: 'The chapter states its subject in one sentence, then spends the rest of its length itemising that sentence.',
        kind: 'Marginal note',
      },
      {
        after: /gave up everything for you/,
        body: 'Set at the width of a receipt, which is what it turns out to be.',
        kind: 'Marginal note',
      },
      {
        after: /^Meet someone new/,
        body: 'The generosity is front-loaded. Interest accrues in the margin.',
        kind: 'Marginal note',
      },
      {
        after: /^Then, once the relationship is established/,
        body: 'The only line in the chapter that admits there is a billing department.',
        kind: 'Marginal note',
      },
      {
        after: /being nice is a crime/,
        body: 'The question is not answered. It is entered as a receivable.',
        kind: 'Marginal note',
      },
    ],
    // Balloons only ever carry a line the manuscript sets as its own line, so
    // the edition quotes this chapter's guilt-trip list and nothing else.
    balloons: ['"I guess I\'m just not important to you."', '"After everything I\'ve done..."'],
    inserts: [
      {
        after: /^Then, once the relationship is established/,
        node: (
          <div className="sat-syn__errata">
            <p className="sat-syn__insert-label">Errata · pasted in by accounts receivable</p>
            <p>
              For “gift”, read “loan”. For “loan”, read “gift, later”. For “I just like helping”, see the appendix,
              which has not been written and is already overdue.
            </p>
            <span className="sat-syn__errata-sign">— Accounts Receivable</span>
          </div>
        ),
      },
    ],
    colophon: 'End of chapter. The gift has been entered as a loan, at the edition’s insistence.',
  },
  {
    key: 's:c8',
    argument: 'The punishment is not the argument. The punishment is the scheduling.',
    plate: RoomPlate,
    plateCaption:
      'Plate VIII — the room after the invitation was declined, and the window that is doing all the talking.',
    notes: [
      {
        after: /^Boundaries are insulting/,
        body: 'The chapter’s premise, stated without flinching: other people are separate organisms.',
        kind: 'Marginal note',
      },
      {
        after: /^Important: Do not mean this\.$/,
        body: 'A stage direction for a performance with one seat in the house.',
        kind: 'Stage direction',
      },
      {
        after: /Wait forty minutes/,
        body: 'The interval is the instrument.',
        kind: 'Stage direction',
      },
      {
        after: /Post something vague about loyalty/,
        body: 'Addressed to no one, timed for everyone.',
        kind: 'Marginal note',
      },
      {
        after: /^This ensures their future independence/,
        body: 'Presented as a sustainability strategy.',
        kind: 'Marginal note',
      },
    ],
    // This chapter's quotations all sit inside their own sentences, so the
    // edition sets it without balloons rather than cutting a paragraph to make
    // one: the stamp carries the joke here.
    balloons: [],
    inserts: [
      {
        after: /^This is treason\.$/,
        node: <TreasonStamp />,
      },
    ],
    colophon: 'End of chapter. The invitation has been declined on your behalf; the edition has kept the receipt.',
  },
  {
    key: 's:c14',
    argument: 'The cat never asked for the sweater. The chapter takes its time noticing.',
    plate: LedgerPlate,
    plateCaption: 'Plate XIV — Ledger, wearing forty hours of work and reviewing it in one movement.',
    notes: [
      {
        after: /^Meet Ledger\.$/,
        body: 'The chapter changes species and keeps the same complaint.',
        kind: 'Marginal note',
      },
      {
        after: /looks permanently disappointed by management/,
        body: 'The only character in the book with a plausible grievance.',
        kind: 'Marginal note',
      },
      {
        after: /^Spend forty hours knitting a sweater/,
        body: 'The expense is the point; the sweater is the occasion.',
        kind: 'Marginal note',
      },
      {
        after: /^Put the sweater on Ledger\./,
        body: 'A review, in one movement.',
        kind: 'Stage direction',
      },
      {
        after: /twelve simpler ways to provide warmth/,
        body: 'The chapter does not list them. That is the joke and the mercy.',
        kind: 'Marginal note',
      },
    ],
    // As in chapter 8: both of this chapter's quoted lines are spoken inside a
    // sentence, so the invoice carries the device and no paragraph is cut to
    // manufacture a balloon.
    balloons: [],
    inserts: [
      {
        after: /^Put the sweater on Ledger\./,
        node: <SweaterInvoice />,
      },
    ],
    colophon: 'End of chapter. Ledger remains unimpressed, and warm.',
  },
];

/**
 * The edition's argument for every contents item, annotated or not.
 *
 * An annotated chapter carries its argument inside its own entry, because the
 * plate and the device belong with it. A plain chapter has no plate, so its
 * opening leaf has room for one sentence and the imprint — and a title page
 * with nothing under the title reads as a page that was never finished. These
 * are the edition's words about the chapter, never the manuscript's prose: one
 * sentence each, keyed to the manuscript's own chapter key, so a chapter that
 * moves keeps its own argument.
 */
const CHAPTER_ARGUMENTS: Record<string, string> = {
  'satire-notice': 'A disclaimer, printed once, so that no page after it has to pretend.',
  'introduction-welcome-to-the-martyr-s-playbook':
    'Everyone is already doing this by accident. The handbook proposes to make it deliberate.',
  'chapter-1-the-foundation-give-until-it-hurts-then-give-more':
    'The first favor is free. The second is where the accounting begins.',
  'chapter-2-become-indispensable':
    'The safest position in any machine is the part nobody else knows how to replace.',
  'chapter-3-the-ledger-keep-score-of-every-single-thing-you-ve-ever-done':
    'Nobody is keeping score, which is precisely what makes keeping score so much work.',
  'chapter-4-the-performance-suffer-loudly':
    'The sigh is the smallest unit of proof a martyr can produce on demand.',
  'chapter-5-resentment-the-fuel-that-keeps-you-going':
    'Resentment is what gratitude becomes when it is stored in the dark.',
  'chapter-7-the-invisible-contract-never-ask-for-what-you-need':
    'An agreement signed by one party is still an agreement to the party who signed it.',
  'chapter-9-relationships-how-to-love-someone-into-resentment':
    'The gift and the mortgage are written on the same paper. Only one of them is shown.',
  'chapter-10-family-the-original-martyr-training-ground':
    'The ledger opens in childhood and is never closed, because closing it would mean forgiveness.',
  'chapter-11-work-professional-martyrdom':
    'The job will replace you in a fortnight. The handbook files this under logistics, not injustice.',
  'chapter-12-the-body-the-martyr-s-final-sacrifice':
    'The body is the last creditor, and the only one that sends a bill you cannot argue with.',
  'chapter-13-the-inevitable-exodus':
    'The room empties slowly, then all at once, and the martyr calls it a surprise.',
  'chapter-15-the-endgame-alone-exhausted-and-bitter':
    'The reward for doing everything is the list of everything. The list is the whole reward.',
  'chapter-16-the-friends-who-left':
    'The letter they never sent, set in the italics of people who have already gone.',
  'chapter-17-put-down-the-ledger':
    'The annoying part is that the alternative is not selfishness. It is arithmetic.',
  'chapter-18-give-without-a-receipt':
    'A gift with no invoice attached. It costs the martyr more than any of the others.',
  'appendix-a-the-martyr-s-mirror-checklist-reflection':
    'The questions are not a diagnosis. They are the ones that arrive at three in the morning.',
  'appendix-b-what-people-are-actually-thinking': 'Nobody in this table is being unkind. That is the difficulty.',
};

const BY_KEY = new Map(CHAPTERS.map((chapter) => [chapter.key, chapter]));

/** The edition's file for this chapter, or nothing. Never a fallback joke. */
export function editionFor(cardKey: string | undefined): ChapterEdition | null {
  if (!cardKey) return null;
  return BY_KEY.get(cardKey) ?? null;
}

/**
 * The editorial sentence a chapter's opening page prints when the chapter has no
 * plate of its own. An annotated chapter keeps the argument in its entry.
 */
export function argumentFor(chapter: { key: string; cardKey?: string }): string | null {
  return editionFor(chapter.cardKey)?.argument ?? CHAPTER_ARGUMENTS[chapter.key] ?? null;
}

/** Chapters the preview has actually annotated, for the reader's own account. */
export const ANNOTATED_KEYS = CHAPTERS.map((chapter) => chapter.key);
