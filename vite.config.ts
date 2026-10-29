import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Ledger file read at dev-serve time and handed to the browser preview.
const LEDGER_PATH = 'content-import/pattern-handbooks/editorial-status.json';

/**
 * DEV-ONLY virtual module exposing the editorial ledger to the in-browser
 * editorial preview (src/hooks/useEditorialDrafts.ts).
 *
 * Production safety, two layers:
 *  1. the only import site sits inside an `import.meta.env.DEV` branch, which
 *     the production build statically eliminates — the module is never even
 *     requested there;
 *  2. if a production build ever DID request it (a future refactor mistake),
 *     load() throws instead of silently embedding the ledger.
 *
 * The browser receives the raw JSON; parsing/validation stays in the pure
 * editorialPromotion domain module.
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
      if (isBuild) {
        throw new Error(`virtual:editorial-ledger must never be loaded during a production build (dev editorial state only). Requested for ${LEDGER_PATH}.`);
      }
      try {
        const parsed: unknown = JSON.parse(readFileSync(join(process.cwd(), LEDGER_PATH), 'utf8'));
        return `export default ${JSON.stringify(parsed)};`;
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
