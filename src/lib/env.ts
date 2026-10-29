// Runtime environment probes shared by pure lib modules.
//
// `import.meta.env.DEV` is only safe to read literally inside Vite-processed
// code; these same modules are imported by `tsx` test scripts where
// `import.meta.env` does not exist. Reading it through this helper keeps the
// modules importable everywhere while still resolving to the real Vite value
// in the browser bundle.

interface MaybeViteImportMeta {
  env?: { DEV?: boolean; PROD?: boolean; MODE?: string };
}

/** True when running in the Vite development runtime (editorial preview). */
export function isDevRuntime(): boolean {
  try {
    const env = (import.meta as MaybeViteImportMeta).env;
    if (!env) return false;
    return env.DEV === true;
  } catch {
    return false;
  }
}

/** True when running inside a real browser (guards storage/DOM access). */
export function isBrowserRuntime(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}
