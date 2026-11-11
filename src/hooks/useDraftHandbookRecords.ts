// Draft handbook readiness for every build.
//
// Draft prose is readable in development AND production; approval is a
// separate status. Components that resolve drafts synchronously (pattern page,
// continuous readers, book view) call this hook so the shared parse has
// finished before they look a manuscript up. One module-level in-flight
// promise means several mounted surfaces never parse the library twice.
//
// Contract:
//  - `ready` flips once after the first load settles (success or failure)
//  - `error` surfaces a parse failure as a string; callers show a clean
//    editorial error and never silently fall back to invented content
//  - `version` changes on every settled load so memoized resolutions can
//    depend on it without re-running on unrelated renders

import { useEffect, useState } from 'react';
import { ensureDraftHandbookRecords, getDraftLoadError, listDraftHandbookRecords } from '../lib/patterns/draftRegistry';

export interface UseDraftHandbookRecordsResult {
  ready: boolean;
  error: string | null;
  /** Increments once per settled load. */
  version: number;
}

export function useDraftHandbookRecords(): UseDraftHandbookRecordsResult {
  const alreadyLoaded = listDraftHandbookRecords().length > 0;
  const [state, setState] = useState<UseDraftHandbookRecordsResult>({
    ready: alreadyLoaded,
    error: alreadyLoaded ? null : getDraftLoadError(),
    version: alreadyLoaded ? 1 : 0,
  });

  useEffect(() => {
    if (state.ready) return;
    let live = true;
    ensureDraftHandbookRecords().then(({ error }) => {
      if (!live) return;
      setState({ ready: true, error, version: 1 });
    });
    return () => {
      live = false;
    };
  }, [state.ready]);

  return state;
}
