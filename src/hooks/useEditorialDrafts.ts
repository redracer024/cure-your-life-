// Development-only hook: loads draft handbook records through the DEV-guarded
// dynamic import in draftRegistry and returns them with editorial-stage
// metadata from the source-controlled ledger.
//
// Contract:
//  - in production builds this resolves to { drafts: [], loading: false,
//    error: null } without ever importing draftSources (the dynamic import is
//    unreachable dead code there and the raw prose chunk is never bundled)
//  - in development a failed source load yields error: string and drafts: []
//    so the UI can show a clean editorial error — no crash, no silent
//    fallback to published content
//  - the ledger is read from a DEV-only virtual module provided by Vite
//    (see vite.config.ts): production bundles contain no fs access and no
//    ledger content at all

import { useEffect, useState } from 'react';
import { listEditorialDrafts, loadDraftHandbookRecords, type EditorialDraftSummary } from '../lib/patterns/draftRegistry';
import type { EditorialStatusLedger } from '../lib/patterns/editorialPromotion';

export interface UseEditorialDraftsResult {
  drafts: EditorialDraftSummary[];
  /** True while the DEV dynamic import is in flight. */
  loading: boolean;
  /** Clean failure detail for the dev editorial error UI, or null. */
  error: string | null;
}

export function useEditorialDrafts(): UseEditorialDraftsResult {
  const [drafts, setDrafts] = useState<EditorialDraftSummary[]>([]);
  const [loading, setLoading] = useState(import.meta.env.DEV);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      // POSITIVE DEV guard: in production builds Vite replaces DEV with false
      // and Rollup tree-shakes this branch — including the dynamic imports of
      // the ledger virtual module and the raw handbook sources — before any
      // module resolution happens. (A negated early-return form would keep
      // the dynamic imports alive in the production graph.)
      if (import.meta.env.DEV) {
        try {
          const ledgerModule = await import('virtual:editorial-ledger');
          const ledger: EditorialStatusLedger = ledgerModule.default;
          const { records, error: loadError } = await loadDraftHandbookRecords();
          if (cancelled) return;
          if (loadError) {
            setError(loadError);
            setLoading(false);
            return;
          }
          setDrafts(listEditorialDrafts(ledger));
          setLoading(false);
        } catch (hookError) {
          if (cancelled) return;
          setError(hookError instanceof Error ? hookError.message : String(hookError));
          setLoading(false);
        }
        return;
      }
      setLoading(false);
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return { drafts, loading, error };
}
