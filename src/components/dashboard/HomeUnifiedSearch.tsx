import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchBodySignal, subscribeDraftHandbookReadiness, type UnifiedSearchResult, type UnifiedSearchType } from '../../lib/search/unifiedSearch';

const TYPE_LABELS: Record<UnifiedSearchType, string> = { medical: 'Medical Dictionary', pattern: 'Pattern Dictionary', attachment: 'Attachment Dynamics', 'relationship-tool': 'Relationship tool', 'regulation-tool': 'Regulation', 'reflection-tool': 'Reflection', practice: 'Practice', profile: 'Profile & privacy', feedback: 'Feedback', 'pattern-dynamics': 'Pattern Dynamics', 'relationship-dynamic': 'Relationship Dynamic', 'safety-construct': 'Safety Construct' };

export function HomeUnifiedSearch({ onSelect }: { onSelect: (result: UnifiedSearchResult) => void }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  // The manuscript chunk parses after the first keystroke; re-run the query
  // when it lands so drafts are searchable without typing again.
  const [, setDraftTick] = useState(0);
  useEffect(() => subscribeDraftHandbookReadiness(() => setDraftTick((tick) => tick + 1)), []);
  const results = searchBodySignal(query);
  const listOpen = query.trim().length > 0;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => setActiveIndex(0), [query]);
  const choose = (result: UnifiedSearchResult) => { onSelect(result); setQuery(''); setActiveIndex(0); };
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setActiveIndex((index) => (index + 1) % results.length); }
    if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setActiveIndex((index) => (index - 1 + results.length) % results.length); }
    if (event.key === 'Enter' && results.length) { event.preventDefault(); choose(results[activeIndex]); }
    if (event.key === 'Escape') { setQuery(''); setActiveIndex(0); }
    if (event.key === 'Tab' && listOpen) { setQuery(''); setActiveIndex(0); }
  };
  // role=search gives Home a real search landmark; the landmark name is kept
  // distinct from the input's "Search BodySignal" label so label lookups stay
  // unambiguous (specs address the combobox by that name).
  return <div role="search" aria-label="BodySignal site search" className="relative flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-black/55 px-3 focus-within:ring-2 focus-within:ring-cyan-300">
    <Search size={18} aria-hidden="true" className="shrink-0 text-cyan-200" />
    <input ref={inputRef} id="home-global-search" role="combobox" aria-autocomplete="list" aria-expanded={listOpen} aria-controls="home-search-results" aria-activedescendant={results[activeIndex] ? `home-search-result-${activeIndex}` : undefined} value={query} onKeyDown={onKeyDown} onChange={(event) => setQuery(event.target.value)} placeholder="Search a symptom, condition, pattern, attachment topic, or tool…" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none" />
    {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="grid min-h-10 min-w-10 place-items-center rounded-lg text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><X size={16}/></button>}
    {listOpen && <div id="home-search-results" role="listbox" aria-label="Search results" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(65vh,28rem)] overflow-y-auto rounded-xl border border-white/15 bg-slate-950 p-2 shadow-2xl">
      {results.length ? results.map((result, index) => <button id={`home-search-result-${index}`} key={result.id} type="button" role="option" aria-selected={activeIndex === index} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(result)} className={`block min-h-14 w-full rounded-lg px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${activeIndex === index ? 'bg-white/10' : 'hover:bg-white/5'}`}><span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-white">{result.title}</strong><span className="rounded-full border border-cyan-300/20 px-2 py-0.5 text-[10px] text-cyan-200">{TYPE_LABELS[result.type]}</span></span>{result.subtitle && <span className="mt-1 block line-clamp-2 break-words text-xs leading-relaxed text-slate-400">{result.subtitle}</span>}</button>) : <p role="status" className="p-4 text-sm text-slate-400">No local results found. Try another word or phrase.</p>}
    </div>}
  </div>;
}
