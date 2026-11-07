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
  peoplePleaserPattern,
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
];