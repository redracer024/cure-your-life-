// Development-only hook: loads draft Safety Construct records (Genre 11)
// through the DEV-guarded loader and surfaces load errors cleanly.
//
// Contract (mirrors useEditorialDrafts / useRelationshipDynamicsDrafts):
//  - in production builds this resolves to { records: [], loading: false,
//    error: null } without ever importing draftSources — the positive DEV
//    branch is dead code, tree-shaken before module resolution
//  - in development a failed load yields error: string and records: [], so the
//    UI shows an editorial error instead of crashing or silently falling back

import { useEffect, useState } from 'react';
import {
  listDraftSafetyConstructs,
  loadDraftSafetyConstructs,
} from '../lib/safetyConstructs/draftRegistry';
import type { SafetyConstructDefinition } from '../lib/safetyConstructs/types';

export interface UseSafetyConstructsDraftsResult {
  records: SafetyConstructDefinition[];
  /** True while the DEV dynamic import is in flight. */
  loading: boolean;
  /** Clean failure detail for the dev editorial error UI, or null. */
  error: string | null;
}

export function useSafetyConstructDrafts(): UseSafetyConstructsDraftsResult {
  const [records, setRecords] = useState<SafetyConstructDefinition[]>([]);
  const [loading, setLoading] = useState(import.meta.env.DEV);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      // POSITIVE DEV guard (same idiom as useRelationshipDynamicsDrafts): in
      // production builds Vite replaces DEV with false and Rollup tree-shakes
      // this branch — including the dynamic imports — before module
      // resolution.
      if (import.meta.env.DEV) {
        try {
          const result = await loadDraftSafetyConstructs();
          if (cancelled) return;
          if (result.error) {
            setError(result.error);
            setRecords([]);
            setLoading(false);
            return;
          }
          setRecords(listDraftSafetyConstructs());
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
