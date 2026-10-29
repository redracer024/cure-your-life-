import React from 'react';
import { Repeat2, ShieldAlert, Stethoscope } from 'lucide-react';
import type { LensChipKind } from '../../lib/patterns/lensChips';

const KIND_LABEL: Record<LensChipKind, string> = {
  'person-pattern': 'Person pattern',
  lookalike: 'Lookalike / context',
  'relationship-dynamic': 'Relationship dynamic',
  'safety-construct': 'Safety & harm',
  'clinical-concept': 'Clinical concept',
};

const KIND_ICON: Partial<Record<LensChipKind, React.ReactNode>> = {
  'relationship-dynamic': <Repeat2 size={11} aria-hidden="true" />,
  'safety-construct': <ShieldAlert size={11} aria-hidden="true" />,
  'clinical-concept': <Stethoscope size={11} aria-hidden="true" />,
};

export interface LensChipProps {
  kind: LensChipKind;
  children: React.ReactNode;
  onClick?: () => void;
  /** Screen-reader context appended after the kind label. */
  title?: string;
}

/**
 * One chip, three visual readings (§32):
 *   filled    — a person pattern
 *   outlined  — a normal/contextual lookalike
 *   badge     — relationship dynamic / safety construct / clinical concept
 *
 * The kind is always exposed to assistive tech, so the distinction is never
 * colour-only.
 */
export function LensChip({ kind, children, onClick, title }: LensChipProps) {
  const icon = KIND_ICON[kind];
  const badge = icon ? KIND_LABEL[kind] : null;

  const className =
    kind === 'person-pattern'
      ? 'border-cyan-300/40 bg-cyan-300/15 text-cyan-50'
      : kind === 'lookalike'
        ? 'border-white/25 bg-transparent text-slate-200'
        : kind === 'safety-construct'
          ? 'border-amber-300/40 bg-amber-300/10 text-amber-100'
          : kind === 'relationship-dynamic'
            ? 'border-violet-300/40 bg-violet-300/10 text-violet-100'
            : 'border-slate-300/30 bg-slate-300/10 text-slate-100';

  const content = (
    <>
      {icon}
      <span>{children}</span>
      {badge && <span className="sr-only"> — {badge}</span>}
    </>
  );

  if (!onClick) {
    return <span className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${className}`}>{content}</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? KIND_LABEL[kind]}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${className}`}
    >
      {content}
    </button>
  );
}
