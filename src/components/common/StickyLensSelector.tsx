// StickyLensSelector — the section title + lens chips that stick while the
// reader is inside the lens-reading section (Connected Exploration Part XXII).
//
// Behavior contract:
//  - STICKY IN PLACE: the parent section wraps this in its own box, so CSS
//    sticky releases automatically once the reader scrolls past the section
//    (no JS scroll listeners, no permanent app-level bar).
//  - ONE ACTIVE LENS: this is a tablist — switching replaces the lens body in
//    place; lenses never stack.
//  - COMPACT ON MOBILE (Part XXIII): one line, horizontally scrollable chips,
//    no two-line giant bar, safe-area padding, 40px touch targets, real
//    keyboard support (arrows/Home/End with roving tabindex).

import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';

export interface LensOption {
  id: string;
  label: string;
  hint?: string;
  /** 'clinical' chips read as medical; 'interpretive' chips never do (XXI). */
  kind?: 'clinical' | 'interpretive';
}

interface StickyLensSelectorProps {
  /** Small section title rendered before the chips (e.g. "Read through a lens"). */
  title: string;
  /** Subject name shown next to the title (e.g. the symptom name). */
  subject?: string;
  lenses: LensOption[];
  activeId: string;
  onChange: (id: string) => void;
  /** Unique prefix for tab/panel aria ids. */
  idPrefix: string;
}

const KIND_STYLES: Record<NonNullable<LensOption['kind']>, string> = {
  clinical:
    'border-sky-400/50 bg-sky-400/10 text-sky-100',
  interpretive:
    'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-white',
};

export function StickyLensSelector({
  title,
  subject,
  lenses,
  activeId,
  onChange,
  idPrefix,
}: StickyLensSelectorProps) {
  const listRef = useRef<HTMLDivElement>(null);

  if (lenses.length === 0) return null;

  const move = (delta: number) => {
    const index = lenses.findIndex((lens) => lens.id === activeId);
    const next = lenses[(index + delta + lenses.length) % lenses.length];
    onChange(next.id);
    const button = listRef.current?.querySelector<HTMLButtonElement>(
      `#${CSS.escape(`${idPrefix}-tab-${next.id}`)}`,
    );
    button?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        move(1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Home':
        event.preventDefault();
        onChange(lenses[0].id);
        break;
      case 'End':
        event.preventDefault();
        onChange(lenses[lenses.length - 1].id);
        break;
    }
  };

  return (
    <div className="sticky top-0 z-20 -mx-1 bg-[#05070b]/92 backdrop-blur-xl border-b border-white/10 rounded-t-xl">
      <div
        className="flex items-center gap-3 px-1 pt-[max(0px,env(safe-area-inset-top))] pb-2"
      >
        <div className="shrink-0 min-w-0">
          <div className="text-[9px] font-mono uppercase tracking-widest text-[#8A94A6] font-black">
            {title}
          </div>
          {subject && (
            <div className="text-[11px] font-mono uppercase tracking-tight text-white/80 truncate">
              {subject}
            </div>
          )}
        </div>
        <div
          ref={listRef}
          role="tablist"
          aria-label={subject ? `${subject} lenses` : 'Reading lenses'}
          onKeyDown={onKeyDown}
          className="flex-1 min-w-0 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-0.5"
        >
          {lenses.map((lens) => {
            const selected = lens.id === activeId;
            return (
              <button
                key={lens.id}
                type="button"
                role="tab"
                id={`${idPrefix}-tab-${lens.id}`}
                aria-selected={selected}
                aria-controls={`${idPrefix}-panel-${lens.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => onChange(lens.id)}
                title={lens.hint}
                className={`shrink-0 min-h-10 px-4 rounded-full border font-mono text-[10px] uppercase tracking-widest font-black whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/70 ${
                  selected
                    ? lens.kind === 'clinical'
                      ? KIND_STYLES.clinical
                      : 'border-indigo-400/60 bg-indigo-400/15 text-indigo-100'
                    : KIND_STYLES[lens.kind ?? 'interpretive']
                }`}
              >
                {lens.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
