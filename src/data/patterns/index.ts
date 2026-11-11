import type { PatternEntry } from '../../types/patterns';

import { martyrPattern } from './strategies/martyr';
import { silencedOnePattern } from './core/silenced-one';
import { overloadedOnePattern } from './strategies/overloaded-one';
import { unheldOnePattern } from './core/unheld-one';
import { controllerPattern } from './core/controller';
import { griefBearerPattern } from './core/grief-bearer';
import { invisibleOnePattern } from './core/invisible-one';
import { perfectionistPattern } from './strategies/perfectionist';
import { entangledOnePattern } from './core/entangled-one';
import { shameBearerPattern } from './core/shame-bearer';
import { overResponsibleOnePattern } from './strategies/over-responsible-one';
import { peoplePleaserPattern } from './strategies/people-pleaser';
import { peoplePleaserClassicPattern } from './strategies/people-pleaser-classic';
import { stonewallerPattern } from './strategies/stonewaller';
import { chronicInterrupterPattern } from './strategies/chronic-interrupter';
import { chronicProcrastinatorPattern } from './strategies/chronic-procrastinator';
import { avoidantOnePattern } from './core/avoidant-one';
import { angerShieldPattern } from './strategies/anger-shield';
import { chronicLiarPattern } from './strategies/chronic-liar';
import { selfAbandonerPattern } from './strategies/self-abandoner';
import { avoiderPattern } from './strategies/avoider';
import { hypervigilantOnePattern } from './core/hypervigilant-one';
import { rescuerPattern } from './strategies/rescuer';

export const PATTERNS_DATA: PatternEntry[] = [
  martyrPattern,
  silencedOnePattern,
  overloadedOnePattern,
  unheldOnePattern,
  controllerPattern,
  griefBearerPattern,
  invisibleOnePattern,
  perfectionistPattern,
  entangledOnePattern,
  shameBearerPattern,
  overResponsibleOnePattern,
  // Production ships the base People-Pleaser record; DEV previews the
  // expanded Classic instead (same id, so no duplicate and no map change).
  ...(import.meta.env?.DEV === true ? [] : [peoplePleaserPattern]),
  ...(import.meta.env?.DEV === true ? [peoplePleaserClassicPattern] : []),
  avoidantOnePattern,
  angerShieldPattern,
  chronicLiarPattern,
  hypervigilantOnePattern,
  rescuerPattern,
  // DEV PREVIEW ONLY. The Self-Abandoner and Avoider classic entries are
  // needs-review draft prose: they render in development (dictionary, search,
  // unified-system links) but must never enter the production bundle.
  // Optional chaining keeps this module importable outside Vite (tsx tests,
  // scripts) where import.meta.env is undefined — those builds exclude the
  // previews, exactly like production. The exclusion is verified mechanically
  // against the real production bundle (see
  // tests/pattern-self-abandoner-classic.ts and
  // tests/pattern-avoider-classic.ts). The published canonical seed records
  // are untouched and ship as before.
  ...(import.meta.env?.DEV === true ? [selfAbandonerPattern, avoiderPattern] : []),
  // Stonewaller Classic (needs-review DEV preview): same wiring precedent as
  // the Self-Abandoner and Avoider previews above — DEV-only, never bundled
  // for production. The published canonical seed record is untouched.
  ...(import.meta.env?.DEV === true ? [stonewallerPattern] : []),
  // Chronic Interrupter + Chronic Procrastinator Classics (needs-review DEV
  // previews): same wiring precedent — DEV-only, never bundled for
  // production. The canonical seed records are untouched.
  ...(import.meta.env?.DEV === true ? [chronicInterrupterPattern, chronicProcrastinatorPattern] : []),
];