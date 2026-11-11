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
  // Complete-structure visibility: the expanded People-Pleaser Classic ships
  // in every build instead of the base record (same id, so no duplicate and
  // no map change). Needs-review status rides on the record itself.
  peoplePleaserClassicPattern,
  avoidantOnePattern,
  angerShieldPattern,
  chronicLiarPattern,
  hypervigilantOnePattern,
  rescuerPattern,
  // Complete-structure visibility: the Self-Abandoner, Avoider, Stonewaller,
  // Chronic Interrupter, and Chronic Procrastinator Classic entries are
  // needs-review draft prose that ships in every build, always behind their
  // honest Draft / Needs review badges. The canonical seed records are
  // untouched.
  selfAbandonerPattern,
  avoiderPattern,
  stonewallerPattern,
  chronicInterrupterPattern,
  chronicProcrastinatorPattern,
];