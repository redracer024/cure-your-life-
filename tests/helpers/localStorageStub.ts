// Node-side localStorage stub for tsx tests.
//
// Import this BEFORE any module that probes `globalThis.localStorage` at load
// time (ES modules evaluate imports in order).

export interface FakeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
  key(index: number): string | null;
  readonly length: number;
  snapshot(): Record<string, string>;
}

export function createFakeStorage(seed: Record<string, string> = {}): FakeStorage {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    clear: () => map.clear(),
    key: (index) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
    snapshot: () => Object.fromEntries(map.entries()),
  };
}

const globalStore = createFakeStorage();
(globalThis as { localStorage?: unknown }).localStorage = globalStore;

export const stubLocalStorage: FakeStorage = globalStore;
