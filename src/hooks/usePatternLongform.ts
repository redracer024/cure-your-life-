// Loads a pattern's long-form manuscript lazily and hands the parsed model to
// the shared page. One chunk per manuscript; the entry bundle stays lean.

import { useEffect, useState } from 'react';
import type { PatternLongform } from '../lib/patterns/longform';
import { loadPatternLongform } from '../lib/patterns/longformSources';

export type PatternLongformState =
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'ready'; model: PatternLongform }
  | { status: 'error' };

export function usePatternLongform(patternId: string | null | undefined): PatternLongformState {
  const [state, setState] = useState<PatternLongformState>({ status: 'none' });

  useEffect(() => {
    if (!patternId) {
      setState({ status: 'none' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    loadPatternLongform(patternId)
      .then((model) => {
        if (cancelled) return;
        setState(model ? { status: 'ready', model } : { status: 'none' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [patternId]);

  return state;
}
