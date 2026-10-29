import React from 'react';
import { getCartoonForPattern } from '../../data/patternCartoons';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';

interface PatternCartoonProps {
  /** Canonical pattern id — the cartoon registry is keyed by this, never a filename. */
  patternId: string;
}

/**
 * The explainer cartoon at the top of a pattern page.
 *
 * These clips run eleven to thirteen seconds and carry their own narration, so the
 * player stays deliberately plain: native controls, no autoplay (a page never
 * starts making noise or movement on its own), no progress row to resume —
 * `decorative` in the registry's terms, so nothing is written to media progress
 * either. The frame reserves the clip's measured aspect ratio so the page does
 * not jump when metadata arrives, and the label above the frame names the clip
 * before it plays, since the page title sits below it.
 */
export function PatternCartoon({ patternId }: PatternCartoonProps) {
  const cartoon = getCartoonForPattern(patternId);
  if (!cartoon) return null;
  const source = sanitizeMediaUrl(cartoon.url);
  if (!source) return null;

  // Floor, never round up: the caption must not claim more seconds than the
  // clip actually runs (the browser's own timer truncates the same way).
  const seconds = Math.floor(cartoon.durationSeconds);

  return (
    <figure data-pattern-cartoon={cartoon.patternId} className="space-y-2">
      <figcaption className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-slate-500">
        <span className="rounded-full border border-white/15 px-2 py-0.5 text-slate-300">Explainer</span>
        <span className="text-slate-400">{cartoon.title}</span>
        <span>{seconds} seconds</span>
      </figcaption>
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
        style={{ aspectRatio: `${cartoon.width} / ${cartoon.height}` }}
      >
        <video
          className="h-full w-full object-contain"
          controls
          muted
          playsInline
          preload="metadata"
          aria-label={`Explainer cartoon: ${cartoon.title}, ${seconds} seconds. ${cartoon.description}`}
        >
          <source src={source} type="video/mp4" />
          Your browser cannot play this clip. The written pattern below covers the same ground.
        </video>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">{cartoon.description}</p>
    </figure>
  );
}
