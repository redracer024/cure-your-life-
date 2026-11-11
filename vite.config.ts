import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Ledger file read at dev-serve time and handed to the browser preview.
const LEDGER_PATH = 'content-import/pattern-handbooks/editorial-status.json';

/**
 * Virtual module exposing the editorial ledger to the in-browser draft
 * surfaces (src/hooks/useEditorialDrafts.ts).
 *
 * Complete-structure visibility: the ledger stage rides along in every build
 * so drafts render behind honest Draft / Needs review / Approved badges
 * everywhere. Privacy, two layers:
 *  1. dev serve hands the browser the raw JSON (review tooling needs it);
 *  2. production builds embed a STRIPPED ledger — guide id plus stage only.
 *     History arrays, reviewer names, timestamps, fingerprints, and notes
 *     never enter the production bundle; stage badges are all the UI reads.
 */
function editorialLedgerVirtualModule(): Plugin {
  const VIRTUAL_ID = 'virtual:editorial-ledger';
  const resolvedId = '\0' + VIRTUAL_ID;
  let isBuild = false;
  return {
    name: 'editorial-ledger-virtual-module',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      try {
        const parsed: unknown = JSON.parse(readFileSync(join(process.cwd(), LEDGER_PATH), 'utf8'));
        if (!isBuild) return `export default ${JSON.stringify(parsed)};`;
        const entries = Array.isArray((parsed as { entries?: unknown }).entries)
          ? ((parsed as { entries: Array<{ guideId?: unknown; stage?: unknown }> }).entries
            .filter((entry) => typeof entry?.guideId === 'string' && typeof entry?.stage === 'string')
            .map((entry) => ({ guideId: entry.guideId, stage: entry.stage })))
          : [];
        return `export default ${JSON.stringify({ version: 1, description: 'stripped build ledger: guide stages only', entries })}`;
      } catch (error) {
        // Missing or malformed ledger during dev serve: an EMPTY ledger with a
        // warning string instead of breaking the dev server; the UI shows the
        // ledger as empty (everything stage draft).
        const detail = String(error).replace(/\\/g, '/').replace(/['`\n]/g, ' ').slice(0, 200);
        return `export default { version: 1, description: 'ledger unreadable at dev-serve time: ${detail}', entries: [] };`;
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), editorialLedgerVirtualModule()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
