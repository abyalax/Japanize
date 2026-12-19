import { refKey, type UnitProgress, type UnitRef } from '../model';
import type { ProgressStore } from './index';

/** In-memory ProgressStore: for static `--fresh` runs, tests and the web prototype. */
export function createMemoryStore(seed?: { progress?: UnitProgress[]; flags?: Record<string, string> }): ProgressStore {
  const progress = new Map<string, UnitProgress>();
  const flags = new Map<string, string>(Object.entries(seed?.flags ?? {}));
  for (const p of seed?.progress ?? []) progress.set(refKey(p.ref), { ...p, ref: { ...p.ref } });

  return {
    get: (ref: UnitRef) => {
      const found = progress.get(refKey(ref));
      return found ? { ...found, ref: { ...found.ref } } : undefined;
    },
    save: (p: UnitProgress) => {
      progress.set(refKey(p.ref), { ...p, ref: { ...p.ref } });
    },
    all: () => [...progress.values()].map((p) => ({ ...p, ref: { ...p.ref } })),
    flag: (key: string) => flags.get(key),
    setFlag: (key: string, value: string) => {
      flags.set(key, value);
    },
    reset: () => {
      progress.clear();
      flags.clear();
    },
  };
}
