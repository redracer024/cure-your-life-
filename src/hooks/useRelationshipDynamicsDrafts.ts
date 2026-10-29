// Development-only hook: loads draft Relationship Dynamic records (Genre 10)
// through the DEV-guarded loader and surfaces load errors cleanly.
//
// Contract (mirrors useEditorialDrafts):
//  - in production builds this resolves to { records: [], loading: false,
//    error: null } without ever importing draftSources — the positive DEV
//    branch is dead code, tree-shaken before module resolution
//  - in development a failed load yields error: string and records: [], so the
//    UI shows an editorial error instead of crashing or silently falling back

import { useEffect, useState } from 'react';
import {
  listDraftRelationshipDynamics,
  loadDraftRelationshipDynamics,
} from '../lib/relationshipDynamics/draftRegistry';
import type { RelationshipDynamicDefinition } from '../lib/relationshipDynamics/types';

export interface UseRelationshipDynamicsDraftsResult {
  records: RelationshipDynamicDefinition[];
  /** True while the DEV dynamic import is in flight. */
  loading: boolean;
  /** Clean failure detail for the dev editorial error UI, or null. */
  error: string | null;
}

export function useRelationshipDynamicsDrafts(): UseRelationshipDynamicsDraftsResult {
  const [records, setRecords] = useState<RelationshipDynamicDefinition[]>([]);
  const [loading, setLoading] = useState(import.meta.env.DEV);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      // POSITIVE DEV guard (same idiom as useEditorialDrafts): in production
      // builds Vite replaces DEV with false and Rollup tree-shakes this branch
      // — including the dynamic imports — before module resolution.
      if (import.meta.env.DEV) {
        try {
          const result = await loadDraftRelationshipDynamics();
          if (cancelled) return;
          if (result.error) {
            setError(result.error);
            setRecords([]);
            setLoading(false);
            return;
          }
          setRecords(listDraftRelationshipDynamics());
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

  return { records, loading, error };
}
