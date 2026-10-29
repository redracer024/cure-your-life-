/// <reference types="vite/client" />

// DEV-only virtual module (vite.config.ts): the editorial ledger for the
// development preview. Never present in production builds.
declare module 'virtual:editorial-ledger' {
  const ledger: import('./lib/patterns/editorialPromotion').EditorialStatusLedger;
  export default ledger;
}
