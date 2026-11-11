// Pattern content hub: one pattern's whole shelf — handbooks, video, audio,
// blueprints — in a single place.
//
// A reader should move Pattern → handbook → related media → pattern without
// hunting across surfaces. The handbook cards below reuse the same Satire /
// Recovery tab components the detail page already renders (one asset, one
// entry, every place it can appear), and the media rows resolve from the
// shared pattern-media registry by stable pattern id — never title matching,
// never a second catalog. Reading positions are untouched: opening a guide
// goes through the same callbacks (and the same position-preserving readers)
// as every other entry point.
//
// Media honesty: video and audio titles are filename-derived and labeled as
// such; slide decks are presented as what they are (Blueprint PDFs that open
// in a new tab), never as videos. A category with nothing linked renders one
// honest empty line — never invented filler, never a dead button.

import React from 'react';
import { ExternalLink, FileText, Headphones, Play } from 'lucide-react';
import type { BrutalGuide, PatternDefinition, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';
import type { PatternMediaItem } from '../../../data/patternMedia';
import { mediaForPattern } from '../../../data/patternMedia';
import { sanitizeMediaUrl } from '../../../lib/media/urlSafety';
import { useMediaProgress } from '../../../hooks/useMediaProgress';
import { buildGuideChapters, manuscriptChapterNumber } from '../../../lib/patterns/guideChapters';
import { guideHasChapterVideos, handbookChapterVideo } from '../../../satire/handbookChapterVideos';
import { AudioPlayer } from '../../media/AudioPlayer';
import { ChapterVideo } from '../../media/ChapterVideo';
import { SatireTab, RecoveryTab } from './PatternDetailTabs';

export interface PatternMediaHubProps {
  pattern: PatternDefinition;
  satire: BrutalGuide | null;
  recovery: RecoveryGuide | null;
  satireSharedWith: string[];
  recoverySharedWith: string[];
  practiceIds: string[];
  onOpenSatire: (slug: string, options?: { preview?: boolean; sectionId?: string | null }) => void;
  onOpenRecovery: (slug: string, options?: { preview?: boolean; sectionId?: string | null }) => void;
  onNavigatePractices: () => void;
}

function HubVideo({ item, videoKey }: { item: PatternMediaItem; videoKey: string }) {
  const safeUrl = sanitizeMediaUrl(item.url);
  const progress = useMediaProgress({
    mediaId: item.id,
    mediaType: 'video',
    contentRef: { type: 'pattern', id: item.patternId ?? '' },
    persistable: true,
  });
  if (!safeUrl) return null;
  return (
    <figure className="space-y-2" data-media-item={videoKey}>
      <div className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
        <video
          controls
          playsInline
          preload="metadata"
          className="h-auto max-h-[60vh] w-full"
          aria-label={`${item.title} (filename-derived title)`}
          data-media-id={item.id}
          onTimeUpdate={(event) => {
            progress.reportTime(event.currentTarget.currentTime, event.currentTarget.duration);
          }}
          onPause={(event) => {
            progress.flushNow(event.currentTarget.currentTime, event.currentTarget.duration);
          }}
          onEnded={(event) => progress.reportEnded(event.currentTarget.duration)}
        >
          <source src={safeUrl} type={item.mime} />
          Your browser cannot play this video. The written pattern covers the same ground.
        </video>
      </div>
      <figcaption className="space-y-0.5">
        <p className="text-sm text-slate-200">{item.title}</p>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">Title from filename, unedited</p>
      </figcaption>
    </figure>
  );
}

export function PatternMediaHub({
  pattern,
  satire,
  recovery,
  satireSharedWith,
  recoverySharedWith,
  practiceIds,
  onOpenSatire,
  onOpenRecovery,
  onNavigatePractices,
}: PatternMediaHubProps) {
  const items = mediaForPattern(pattern.id);
  const videos = items.filter((item) => item.kind === 'video');
  const audio = items.filter((item) => item.kind === 'audio');
  const slides = items.filter((item) => item.kind === 'pdf');
  const hasBooks = Boolean(satire || recovery);

  return (
    <div className="space-y-5">
      <section aria-labelledby="hub-books" className="space-y-3">
        <h3 id="hub-books" className="flex items-center gap-2 text-base font-bold text-white">
          <Play size={15} aria-hidden="true" className="text-amber-300" /> Handbooks for this pattern
        </h3>
        {hasBooks ? (
          <div className="space-y-3">
            <SatireTab satire={satire} sharedWithTitles={satireSharedWith} onOpenSatire={onOpenSatire} />
            <RecoveryTab recovery={recovery} practiceIds={practiceIds} sharedWithTitles={recoverySharedWith} onOpenRecovery={onOpenRecovery} onNavigatePractices={onNavigatePractices} />
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
            <strong className="block text-slate-300">No handbooks for this pattern yet.</strong>
            The satirical and recovery manuscripts arrive through editorial review — nothing is summarized or faked in the meantime.
          </p>
        )}
      </section>

      {(satire && guideHasChapterVideos(satire.id)) || (recovery && guideHasChapterVideos(recovery.id)) ? (
        <section aria-labelledby="hub-chapter-videos" className="space-y-4">
          <h3 id="hub-chapter-videos" className="flex items-center gap-2 text-base font-bold text-white">
            <Play size={15} aria-hidden="true" className="text-amber-300" /> Handbook chapters on video
          </h3>
          {([
            { guide: satire, kind: 'Satire' as const, onOpen: onOpenSatire },
            { guide: recovery, kind: 'Recovery' as const, onOpen: onOpenRecovery },
          ]).map(({ guide, kind, onOpen }) => {
            if (!guide || !guideHasChapterVideos(guide.id)) return null;
            const groups = buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle });
            const chapters = groups
              .map((group) => ({
                group,
                number: manuscriptChapterNumber(group.lead.heading),
              }))
              .filter((entry): entry is { group: (typeof groups)[number]; number: number } => entry.number !== null);
            if (chapters.length === 0) return null;
            return (
              <div key={kind} className="space-y-3">
                <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">{kind}</h4>
                <ul className="space-y-4">
                  {chapters.map(({ group, number }) => {
                    const video = handbookChapterVideo(guide.id, number);
                    const short = group.lead.heading.replace(/^\s*chapter\s+\d+\s*:?\s*/i, '').trim() || group.lead.heading;
                    return (
                      <li key={group.lead.id} className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm text-slate-200">
                            <span className="font-bold text-white">Chapter {number}</span>
                            <span className="text-slate-400"> — {short}</span>
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpen(guide.slug, { preview: !guide.published, sectionId: group.lead.id })}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                          >
                            Read the chapter
                          </button>
                        </div>
                        {video ? (
                          <ChapterVideo url={video.url} title={video.label} chapterLabel={video.label} />
                        ) : (
                          <p role="note" className="rounded-xl border border-dashed border-white/15 p-3 text-xs leading-relaxed text-slate-400">
                            Chapter video hasn&apos;t been added yet.
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>
      ) : null}

      <section aria-labelledby="hub-watch" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="hub-watch" className="flex items-center gap-2 text-base font-bold text-white">
            <Play size={15} aria-hidden="true" className="text-cyan-300" /> Watch
          </h3>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'mediaCenter' }))}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Browse the Media Center
          </button>
        </div>
        {videos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
            No videos are linked to this pattern yet. Linked videos appear here instead of only on a separate media page.
          </p>
        ) : (
          <div className="space-y-5">
            {videos.map((item) => HubVideo({ item, videoKey: item.id }))}
          </div>
        )}
      </section>

      <section aria-labelledby="hub-listen" className="space-y-3">
        <h3 id="hub-listen" className="flex items-center gap-2 text-base font-bold text-white">
          <Headphones size={15} aria-hidden="true" className="text-cyan-300" /> Listen
        </h3>
        {audio.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
            No audio is linked to this pattern yet. Spoken episodes play here with their own progress, independent of any video.
          </p>
        ) : (
          <div className="space-y-4">
            {audio.map((item) => (
              <div key={item.id} className="space-y-1 rounded-2xl border border-white/10 bg-black/25 p-4">
                <p className="text-sm text-slate-200">{item.title}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Title from filename, unedited</p>
                <AudioPlayer
                  resource={{
                    id: item.id,
                    type: 'audio',
                    title: item.title,
                    url: item.url,
                    relatedEntityType: 'pattern',
                    relatedEntityId: pattern.id,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="hub-blueprints" className="space-y-3">
        <h3 id="hub-blueprints" className="flex items-center gap-2 text-base font-bold text-white">
          <FileText size={15} aria-hidden="true" className="text-cyan-300" /> Blueprints
        </h3>
        {slides.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-xs leading-relaxed text-slate-400">
            No blueprint decks are linked to this pattern yet. Decks are PDFs — they open as documents, never as videos.
          </p>
        ) : (
          <ul className="space-y-2">
            {slides.map((item) => (
              <li key={item.id}>
                <a
                  href={sanitizeMediaUrl(item.url) || item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-2.5 text-left hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <span>
                    <span className="block text-sm text-slate-200">{item.title}</span>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500">Blueprint PDF · opens in a new tab · title from filename</span>
                  </span>
                  <ExternalLink size={14} aria-hidden="true" className="shrink-0 text-slate-400" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
