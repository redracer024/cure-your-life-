import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { VideoPlayer } from '../media/VideoPlayer';
import { loadEvent, loadEventIndex, type EventCollection, type EventSummary } from '../../lib/video/client';
import './events.css';

// The public event-comedy library.
//
// Three surfaces in one room: the events index, one collection, and the shared
// player. Everything here reads the public API, which only ever returns
// explicitly published, approved, file-backed clips — so there is no
// "unpublished" branch to build and no diagnostic to hide.
//
// Framing is the file's own: a landscape clip gets a 16:9 stage and a portrait
// clip gets 9:16. Nothing is cropped to fit a feed.

function formatDuration(seconds: number | null): string | null {
  if (!seconds || !Number.isFinite(seconds)) return null;
  return `${seconds.toFixed(1)}s`;
}

const EventIndex: React.FC<{ collections: EventSummary[]; onOpen: (slug: string) => void }> = ({ collections, onOpen }) => (
  <div className="events-index" data-testid="events-index">
    {collections.map((collection, index) => (
      <button
        key={collection.slug}
        type="button"
        className="events-card"
        data-testid="event-card"
        onClick={() => onOpen(collection.slug)}
        aria-label={`Open ${collection.title}`}
      >
        <span className="events-card__index">{String(index + 1).padStart(2, '0')}</span>
        <span className="events-card__year">{collection.eventYear ?? '—'}</span>
        <span className="events-card__title">{collection.title}</span>
        {collection.subtitle && <span className="events-card__subtitle">{collection.subtitle}</span>}
        <span className="events-card__count">
          {collection.count} {collection.count === 1 ? 'sketch' : 'sketches'}
        </span>
      </button>
    ))}
  </div>
);

export const EventsLibrary: React.FC = () => {
  const [index, setIndex] = useState<EventSummary[] | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [collection, setCollection] = useState<EventCollection | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);
  const [explanationOpen, setExplanationOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const loadIndex = useCallback((signal?: AbortSignal) => {
    setIndexError(null);
    loadEventIndex(signal)
      .then((collections) => {
        // Always land on the index, even when only one event is published: the
        // event list is a real surface, not a doorway to be skipped.
        setIndex(collections);
      })
      .catch((error: Error) => {
        if (error.name === 'AbortError') return;
        setIndexError(error.message);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadIndex(controller.signal);
    return () => controller.abort();
  }, [loadIndex]);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    setCollection(null);
    setCollectionError(null);
    setMediaError(false);
    setExplanationOpen(false);
    loadEvent(slug, controller.signal)
      .then((next) => {
        setCollection(next);
        setActiveCode(next.sketches[0]?.code ?? null);
      })
      .catch((error: Error) => {
        if (error.name === 'AbortError') return;
        setCollectionError(error.message);
      });
    return () => controller.abort();
  }, [slug]);

  // Playback stops when the room is left: the element is unmounted with the
  // tree, and this pause is the belt-and-braces for a future keep-alive layout.
  useEffect(
    () => () => {
      stageRef.current?.querySelector('video')?.pause();
    },
    [],
  );

  const active = collection?.sketches.find((sketch) => sketch.code === activeCode) ?? null;

  if (indexError) {
    return (
      <div className="events-state" data-testid="events-error" role="alert">
        <AlertCircle size={18} aria-hidden="true" />
        <p>The event library couldn’t be loaded. {indexError}</p>
        <button type="button" className="events-button" onClick={() => loadIndex()} data-testid="events-retry">
          <RotateCcw size={13} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  if (!index) {
    return (
      <div className="events-state" role="status" data-testid="events-loading">
        <Loader2 size={16} className="events-spin" aria-hidden="true" />
        <p>Opening the archive…</p>
      </div>
    );
  }

  if (index.length === 0) {
    return (
      <div className="events-state" data-testid="events-empty">
        <Sparkles size={18} aria-hidden="true" />
        <p>No event has been published yet. The sketches are being reviewed.</p>
      </div>
    );
  }

  return (
    // Own scroll region. The shell clips its content area (overflow-hidden) and
    // puts the footer after it, so a room that grew past the band used to run
    // underneath the footer with no way to scroll back to its controls. This
    // element is the viewport the stage sizes itself against (`cqh`), too.
    <main className="events-scroll" data-testid="events-scroll">
      <div className="events-room">
      {/* The index gets the editorial banner. Once a collection is open the
          room is a screening room: a single compact bar with the way back and
          the collection it is showing, so the footage gets the height the
          banner used to take. */}
      {!slug && (
        <header className="events-header">
          <p className="events-eyebrow">Event comedy</p>
          <h1 className="events-title">Ten seconds, one historical disaster</h1>
          <p className="events-lede">
            Short animated sketches staged at the events everyone remembers. The pattern and the character are named
            beside the clip, never drawn over it.
          </p>
        </header>
      )}

      {slug && (
        <div className="events-room-bar">
          <button type="button" className="events-back" onClick={() => setSlug(null)} data-testid="events-back">
            <ArrowLeft size={13} aria-hidden="true" /> All events
          </button>
          {collection && (
            <div className="events-room-bar__text">
              <h1 className="events-room-bar__title">{collection.title}</h1>
              <p className="events-room-bar__meta">
                {collection.eventYear ?? ''}
                {collection.subtitle ? ` · ${collection.subtitle}` : ''}
                {/* The subtitle describes the series; this states what can be
                    watched right now, so a partly reviewed collection does not
                    read as a complete one. */}
                {` · ${collection.sketches.length} available now`}
              </p>
            </div>
          )}
        </div>
      )}

      {!slug && <EventIndex collections={index} onOpen={setSlug} />}

      {slug && collectionError && (
        <div className="events-state" role="alert" data-testid="event-error">
          <AlertCircle size={18} aria-hidden="true" />
          <p>This collection couldn’t be loaded. {collectionError}</p>
          <button type="button" className="events-button" onClick={() => setSlug(slug)}>
            <RotateCcw size={13} aria-hidden="true" /> Try again
          </button>
        </div>
      )}

      {slug && !collection && !collectionError && (
        <div className="events-state" role="status" data-testid="event-loading">
          <Loader2 size={16} className="events-spin" aria-hidden="true" />
          <p>Loading the collection…</p>
        </div>
      )}

      {collection && collection.sketches.length === 0 && (
        <div className="events-state" data-testid="event-empty">
          <p>This collection has no published sketches yet.</p>
        </div>
      )}

      {collection && collection.sketches.length > 0 && (
        <section className="event-collection" aria-label={collection.title}>
          <div className="event-layout">
            <div className="event-stage-column">
              {active && (
                <div
                  ref={stageRef}
                  className="event-stage"
                  data-testid="event-stage"
                  data-orientation={active.orientation}
                  // Media errors do not bubble, so the stage listens in the
                  // capture phase and offers its own retry.
                  onErrorCapture={() => setMediaError(true)}
                  // Both the ratio and its numeric form are handed to CSS: the
                  // ratio reserves the clip's shape, the number caps the width
                  // so a short viewport shrinks the stage instead of pushing the
                  // player under the shell footer.
                  style={{
                    ['--event-aspect' as string]: `${active.width} / ${active.height}`,
                    ['--event-ratio' as string]: String(active.width / active.height),
                  }}
                >
                  {mediaError ? (
                    <div className="event-stage__error" role="alert" data-testid="event-playback-error">
                      <AlertCircle size={18} aria-hidden="true" />
                      <p>This clip didn’t load. The file may be missing or your connection may be blocking it.</p>
                      <button
                        type="button"
                        className="events-button"
                        onClick={() => {
                          setMediaError(false);
                          setPlayerKey((key) => key + 1);
                        }}
                        data-testid="event-playback-retry"
                      >
                        <RotateCcw size={13} aria-hidden="true" /> Retry
                      </button>
                    </div>
                  ) : (
                    <div key={`${active.code}-${playerKey}`}>
                      <VideoPlayer
                        resource={{
                          id: `event-${collection.slug}-${active.code}`,
                          type: 'video',
                          title: `${active.code} · ${active.title}`,
                          url: active.videoUrl,
                          durationSeconds: active.durationSeconds ?? undefined,
                          relatedEntityType: 'event-sketch',
                          relatedEntityId: active.code,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Everything about the clip lives beside the footage on a wide
                screen and under it on a phone — never over it. The rail is the
                grid's second column, so the stage can take the full height the
                shell leaves without pushing the title or the patterns away. */}
            <div className="event-rail">
              {active && (
                <div className="event-caption">
                  <p className="event-caption__code">{active.code}</p>
                  <h3 className="event-caption__title">{active.title}</h3>
                  <div className="event-caption__row">
                    {formatDuration(active.durationSeconds) && <span className="event-tag">{formatDuration(active.durationSeconds)}</span>}
                    <span className="event-tag">{active.orientation}</span>
                    {active.characters.map((character) => (
                      <span key={character.label} className="event-tag event-tag--character" title={character.behavior ?? undefined}>
                        {character.label}
                      </span>
                    ))}
                  </div>

                  {active.patterns.length > 0 && (
                    <div className="event-patterns" data-testid="event-pattern-labels">
                      {active.patterns.map((pattern) =>
                        pattern.href ? (
                          <a
                            key={pattern.name}
                            className="event-pattern"
                            href={pattern.href}
                            data-testid="event-pattern-link"
                            title={
                              pattern.status && pattern.status !== 'published'
                                ? `${pattern.name} is a draft page in this build`
                                : `Open ${pattern.name}`
                            }
                          >
                            {pattern.name}
                            {pattern.status && pattern.status !== 'published' && (
                              <span className="event-pattern__status">{pattern.status.replace('-', ' ')}</span>
                            )}
                          </a>
                        ) : (
                          <span key={pattern.name} className="event-pattern event-pattern--plain" title="No pattern page for this label">
                            {pattern.name}
                          </span>
                        ),
                      )}
                    </div>
                  )}

                  {active.explanation && (
                    <div className="event-explanation">
                      <button
                        type="button"
                        className="event-explanation__toggle"
                        aria-expanded={explanationOpen}
                        onClick={() => setExplanationOpen((open) => !open)}
                        data-testid="event-explanation-toggle"
                      >
                        {explanationOpen ? 'Show less' : 'Show more — why this is funny'}
                      </button>
                      {explanationOpen && (
                        <p className="event-explanation__body" data-testid="event-explanation">
                          {active.explanation}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <nav className="event-queue" aria-label={`Sketches in ${collection.title}`}>
              {collection.sketches.map((sketch) => (
                <button
                  key={sketch.code}
                  type="button"
                  className={`event-queue__item${sketch.code === activeCode ? ' is-active' : ''}`}
                  aria-current={sketch.code === activeCode ? 'true' : undefined}
                  onClick={() => {
                    setActiveCode(sketch.code);
                    setMediaError(false);
                    setPlayerKey((key) => key + 1);
                    setExplanationOpen(false);
                  }}
                  data-testid="event-sketch-option"
                >
                  <span className="event-queue__code">{sketch.code}</span>
                  <span className="event-queue__title">{sketch.title}</span>
                  {sketch.patterns[0] && <span className="event-queue__pattern">{sketch.patterns[0].name}</span>}
                </button>
              ))}
              </nav>
            </div>
          </div>
        </section>
      )}
      </div>
    </main>
  );
};
