// One media item, played on purpose.
//
// Ported from the experimental worktree. Two adaptations:
//   - items and handbook links resolve through the unified media and handbook
//     catalogs (chapter films join when the Martyr book loads);
//   - back, handbook, and up-next navigation use in-tab callbacks.
// Player behavior is unchanged: video/audio preload metadata only, leaving
// the detail view never leaves audio behind, PDFs open as documents.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { loadHandbookCatalog, pairForPattern, type HandbookEntry } from '../../lib/library/handbookCatalog';
import { allMediaItems, martyrFilmItems, type MediaItem } from '../../lib/media/unifiedMedia';
import { sanitizeMediaUrl } from '../../lib/media/urlSafety';
import { LibraryBar, type LibrarySection } from './LibraryBar';

function useCatalog() {
  const [entries, setEntries] = useState<HandbookEntry[] | null>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  useEffect(() => {
    let live = true;
    setItems(allMediaItems());
    loadHandbookCatalog().then(({ entries: next }) => {
      if (!live) return;
      setEntries(next);
      // Films for the approved second edition resolve wherever the handbook
      // does — the lookup runs in every build but only development catalog
      // loads carry the unpublished entry, with its honest badges.
      const martyr = next.find((entry) => entry.guideId === 'brutal-martyr-ledger');
      setItems(allMediaItems(martyr ? martyrFilmItems(martyr.book) : []));
    });
    return () => {
      live = false;
    };
  }, []);
  return { entries, items };
}

export interface MediaDetailNav {
  onOpenBook: (guideId: string) => void;
  onOpenMedia: (mediaId: string) => void;
  onOpenPattern: (patternSlug: string) => void;
  onBack: () => void;
  onNavigateBar: (section: LibrarySection) => void;
}

function HandbookLinks({ item, entries, nav }: { item: MediaItem; entries: readonly HandbookEntry[]; nav: MediaDetailNav }) {
  const links: { guideId: string; label: string }[] = [];
  if (item.handbookGuideId && item.chapterKey) {
    links.push({
      guideId: item.handbookGuideId,
      label: item.chapterTitle ? `Watch in its chapter · ${item.chapterTitle}` : 'Open the handbook',
    });
  } else if (item.patternId) {
    const pair = pairForPattern(entries, item.patternId);
    if (pair.satire) {
      links.push({ guideId: pair.satire.guideId, label: `Satire handbook · ${pair.satire.title}` });
    }
    if (pair.recovery) {
      links.push({ guideId: pair.recovery.guideId, label: `Recovery handbook · ${pair.recovery.title}` });
    }
  }
  if (links.length === 0) return null;
  return (
    <div className="lib-detail__links">
      {links.map((link) => (
        <button key={link.guideId} type="button" className="lib-btn" onClick={() => nav.onOpenBook(link.guideId)}>
          {link.label}
        </button>
      ))}
    </div>
  );
}

function MediaPlayer({ item }: { item: MediaItem }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState('16 / 9');
  const [duration, setDuration] = useState<number | null>(null);
  const safeUrl = sanitizeMediaUrl(item.url);

  // Leaving the detail view must never leave audio behind.
  useEffect(
    () => () => {
      videoRef.current?.pause();
      audioRef.current?.pause();
    },
    [],
  );

  if (!safeUrl || failed) {
    return (
      <div className="lib-stage lib-stage--audio">
        <p className="lib-note" role="alert">
          {!safeUrl ? 'This item has no playable URL.' : 'This file could not be loaded. It may be unavailable.'}
        </p>
      </div>
    );
  }

  if (item.kind === 'pdf') {
    return (
      <div className="lib-stage lib-stage--audio">
        <p className="lib-stage__glyph" aria-hidden="true">
          ❏
        </p>
        <p className="lib-detail__links" style={{ justifyContent: 'center' }}>
          <a className="lib-btn" href={safeUrl} target="_blank" rel="noreferrer">
            Open the blueprint (PDF)
          </a>
        </p>
        <p className="lib-note">Blueprint decks open as documents — dozens of pages, not a stream.</p>
      </div>
    );
  }

  if (item.kind === 'audio') {
    return (
      <div className="lib-stage lib-stage--audio">
        <p className="lib-stage__glyph" aria-hidden="true">
          ♪
        </p>
        <audio
          ref={audioRef}
          controls
          playsInline
          preload="metadata"
          style={{ width: '100%', marginTop: 16 }}
          aria-label={item.title}
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration);
          }}
          onError={() => setFailed(true)}
        >
          <source src={safeUrl} type={item.mime} />
        </audio>
        {duration !== null && (
          <p className="lib-note">
            {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, '0')} · keeps playing while you
            browse this page
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="lib-stage" style={{ aspectRatio: item.width && item.height ? undefined : ratio }}>
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        aria-label={item.title}
        onLoadedMetadata={(event) => {
          const target = event.currentTarget;
          if (target.videoWidth > 0 && target.videoHeight > 0) {
            setRatio(`${target.videoWidth} / ${target.videoHeight}`);
          }
        }}
        onError={() => setFailed(true)}
      >
        <source src={safeUrl} type={item.mime} />
      </video>
    </div>
  );
}

const KIND_LABEL: Record<string, string> = { video: 'Video', audio: 'Audio', pdf: 'Blueprint' };

export function MediaDetail({ mediaId, nav }: { mediaId: string; nav: MediaDetailNav }) {
  const { entries, items } = useCatalog();
  const item = items?.find((candidate) => candidate.id === mediaId) ?? null;

  const upNext = useMemo(() => {
    if (!items || !item) return [];
    const same = items.filter((candidate) => candidate.id !== item.id && candidate.category === item.category);
    const others = items.filter((candidate) => candidate.id !== item.id && candidate.category !== item.category);
    return [...same, ...others].slice(0, 6);
  }, [items, item]);

  if (items === null) {
    return (
      <div className="lib-room">
        <LibraryBar current="media" onNavigate={nav.onNavigateBar} />
        <div className="lib-state">
          <h1>Cueing the media…</h1>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="lib-room">
        <LibraryBar current="media" onNavigate={nav.onNavigateBar} />
        <div className="lib-state" role="alert">
          <h1>Nothing is shelved here</h1>
          <p>
            There is no media item with the id “{mediaId}”.{' '}
            <button type="button" className="lib-btn" onClick={nav.onBack}>
              Back to the Media Center
            </button>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="lib-room">
      <LibraryBar current="media" onNavigate={nav.onNavigateBar} />
      <div className="lib-detail">
        <button type="button" className="lib-detail__back" onClick={nav.onBack}>
          ← Media Center
        </button>
        <MediaPlayer item={item} />
        <h1 className="lib-detail__title">{item.title}</h1>
        <p className="lib-detail__meta">
          {KIND_LABEL[item.kind] ?? item.kind}
          {item.patternId ? ` · ${item.patternId}` : ''}
          {item.durationSeconds ? ` · ${Math.floor(item.durationSeconds / 60)}:${String(Math.floor(item.durationSeconds % 60)).padStart(2, '0')}` : ''}
        </p>
        {item.description && <p className="lib-deck">{item.description}</p>}
        {!item.description && item.category !== 'chapter-film' && (
          <p className="lib-note">Title follows the uploaded filename.</p>
        )}
        <HandbookLinks item={item} entries={entries ?? []} nav={nav} />
        {item.kind !== 'pdf' && (
          <p className="lib-note">Plays from Cloudflare R2 on purpose — press play, seek freely, fullscreen where offered.</p>
        )}
        {upNext.length > 0 && (
          <section aria-label="Up next">
            <h2 className="lib-section-title">Up next</h2>
            <ul className="lib-media-grid">
              {upNext.map((next) => (
                <li key={next.id} className="lib-media-card">
                  <button type="button" className="lib-media-open" onClick={() => nav.onOpenMedia(next.id)} aria-label={`Open ${next.title}`}>
                    <span className="lib-thumb">
                      <span className="lib-thumb__glyph" aria-hidden="true">
                        {next.kind === 'audio' ? '♪' : next.kind === 'pdf' ? '❏' : '▶'}
                      </span>
                    </span>
                    <span className="lib-media-body">
                      <span className="lib-media-sub">{next.category}</span>
                      <span className="lib-media-title">{next.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export default MediaDetail;
