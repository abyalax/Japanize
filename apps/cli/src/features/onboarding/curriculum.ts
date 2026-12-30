/**
 * Manifest kurikulum opsional (`curriculum.json` di folder data). Kosakata dan lesson.json tidak punya
 * field level, jadi manifest inilah yang memberi level selain N5 dan mengatur urutan unit grammar.
 * Manifest hanya mengatur level dan urutan; isi pola tetap dari grammar.json.
 *
 *   {
 *     "levels": { "lesson": { "2": "N4" }, "grammar": { "5": "N4" }, "sentences": { "2": "N4" } },
 *     "grammarOrder": ["n-wa-n-desu", "n-dewa-arimasen"]
 *   }
 *
 * Penomoran unit grammar mengikuti `grammarOrder` lebih dulu, sisanya menurut urutan seed. Nomor di `levels`
 * memakai nomor unit setelah pengurutan. Isi yang tidak valid diabaikan (manifest tidak pernah menggagalkan aplikasi).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isJlptLevel, type JlptLevel } from '@japanize/onboarding';

export const CURRICULUM_FILE = 'curriculum.json';

export type CurriculumTrack = 'lesson' | 'grammar' | 'sentences';

export interface Curriculum {
  levels: Record<CurriculumTrack, Map<number, JlptLevel>>;
  grammarOrder: string[];
}

const TRACKS: readonly CurriculumTrack[] = ['lesson', 'grammar', 'sentences'];

export const emptyCurriculum = (): Curriculum => ({
  levels: { lesson: new Map(), grammar: new Map(), sentences: new Map() },
  grammarOrder: [],
});

/** Baca manifest dari folder data; file tidak ada atau rusak = manifest kosong (semua default). */
export function loadCurriculum(dataDir: string | null): Curriculum {
  const curriculum = emptyCurriculum();
  if (!dataDir) return curriculum;
  const path = join(dataDir, CURRICULUM_FILE);
  if (!existsSync(path)) return curriculum;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return curriculum;
  }
  if (typeof raw !== 'object' || raw === null) return curriculum;
  const { levels, grammarOrder } = raw as { levels?: unknown; grammarOrder?: unknown };

  if (typeof levels === 'object' && levels !== null) {
    for (const track of TRACKS) {
      const entries = (levels as Record<string, Record<string, string>>)[track];
      if (typeof entries !== 'object' || entries === null) continue;
      for (const [key, value] of Object.entries(entries)) {
        const number = Number(key);
        const level = typeof value === 'string' ? value.toUpperCase() : '';
        if (Number.isInteger(number) && number >= 1 && isJlptLevel(level)) curriculum.levels[track].set(number, level);
      }
    }
  }
  if (Array.isArray(grammarOrder)) {
    curriculum.grammarOrder = [...new Set(grammarOrder.filter((id): id is string => typeof id === 'string'))];
  }
  return curriculum;
}

/** Urutkan pola: id di `order` lebih dulu (sesuai urutannya), sisanya tetap menurut urutan asli. */
export function orderByManifest<T extends { id: string }>(items: readonly T[], order: readonly string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i] as const));
  const listed = items.filter((p) => rank.has(p.id)).sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  return [...listed, ...items.filter((p) => !rank.has(p.id))];
}
