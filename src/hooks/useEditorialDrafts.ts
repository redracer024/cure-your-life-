// Editorial-drafts hook: runs in every build and returns the readable draft
// records with editorial-stage metadata from the source-controlled ledger —
// always behind honest Draft / Needs review / Approved badges. Readability is
// not approval: the prose is available everywhere, the stage is a status.
//
// Contract:
//  - a failed source load yields error: string and drafts: [] so the UI can
//    show a clean editorial error — no crash, no silent fallback to
//    published content
//  - the ledger is read from a virtual module provided by Vite
//    (see vite.config.ts): dev serve gets the raw JSON, every build ships
//    guide stages only (no history, reviewers, or private notes)

import { useEffect, useState } from 'react';
import { listEditorialDrafts, loadDraftHandbookRecords, type EditorialDraftSummary } from '../lib/patterns/draftRegistry';
import { EDITORIAL_STAGE_LABELS, editorialStageOf, type EditorialStatusLedger } from '../lib/patterns/editorialPromotion';

export interface UseEditorialDraftsResult {
  drafts: EditorialDraftSummary[];
  /** True while the DEV dynamic import is in flight. */
  loading: boolean;
  /** Clean failure detail for the dev editorial error UI, or null. */
  error: string | null;
}

export function useEditorialDrafts(): UseEditorialDraftsResult {
  const [drafts, setDrafts] = useState<EditorialDraftSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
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
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return { drafts, loading, error };
}
