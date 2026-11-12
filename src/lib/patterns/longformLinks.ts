// Resolves the pattern names a manuscript section actually mentions.
//
// Requirement: link an adjacent pattern only when the catalog really carries
// it; leave every other name as ordinary text. This module therefore returns
// LINKS ONLY for exact catalog title/alias matches (whole-phrase, longest
// first) and never invents a target, a slug, or a "similar pattern" guess.

import { listAllPatterns } from './catalog';
import type { PatternDefinition } from './canonicalPattern';

export interface AdjacentPatternLink {
  id: string;
  slug: string;
  title: string;
}

const MIN_TITLE_LENGTH = 4;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Catalog patterns whose title or alias appears verbatim in `text`. Self is
 * excluded. Ordered by where they first appear; capped so the row stays a
 * reading aid rather than a wall of chips.
 */
export function findAdjacentPatternLinks(text: string, options: { excludePatternId?: string; limit?: number } = {}): AdjacentPatternLink[] {
  const normalized = ` ${normalize(text)} `;
  const candidates: { pattern: PatternDefinition; name: string; index: number }[] = [];

  for (const pattern of listAllPatterns()) {
    if (pattern.id === options.excludePatternId) continue;
    const names = [pattern.title, ...pattern.aliases].filter((name) => normalize(name).length >= MIN_TITLE_LENGTH);
    for (const name of names) {
      const needle = normalize(name);
      if (!needle) continue;
      const exactSpaced = new RegExp(`(^| )${escapeRegExp(needle)}( |$)`);
      // Titles such as "Energy Vampire" read as nouns in running prose; require
      // the phrase to appear as written (whole words), not as a substring.
      if (!exactSpaced.test(normalized)) continue;
      const index = normalized.indexOf(` ${needle} `);
      candidates.push({ pattern, name, index: index === -1 ? Number.MAX_SAFE_INTEGER : index });
      break;
    }
  }

  candidates.sort((a, b) => a.index - b.index || a.pattern.title.localeCompare(b.pattern.title));
  const seen = new Set<string>();
  const links: AdjacentPatternLink[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.pattern.id)) continue;
    seen.add(candidate.pattern.id);
    links.push({ id: candidate.pattern.id, slug: candidate.pattern.slug, title: candidate.pattern.title });
    if (links.length >= (options.limit ?? 8)) break;
  }
  return links;
}
