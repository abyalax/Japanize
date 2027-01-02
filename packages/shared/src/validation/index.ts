/**
 * Parsing pilihan pelajaran: "all", "1", "1,3", "2-4", "1-3,5".
 * Port 1:1 dari kosakata/core/selection.py.
 */

import type { Direction, Locale, Mode } from '../types/index.js';

const ALL_WORDS = new Set(['', 'all', 'semua', '*']);

export class LessonSelectionError extends Error {}

export function formatLessons(selection: Iterable<number> | null): string {
  if (selection === null) return 'all';
  const nums = [...new Set(selection)].sort((a, b) => a - b);
  if (nums.length === 0) return 'all';
  const runs: [number, number][] = [[nums[0], nums[0]]];
  for (const n of nums.slice(1)) {
    const last = runs[runs.length - 1];
    if (n === last[1] + 1) last[1] = n;
    else runs.push([n, n]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(',');
}

/**
 * Kembalikan array nomor pelajaran (terurut, unik), atau null bila artinya "semua".
 * Melempar LessonSelectionError (pesan Indonesia) bila format salah / pelajaran tidak ada.
 */
export function parseLessons(spec: string, available?: Iterable<number>): number[] | null {
  const text = spec.trim().toLowerCase();
  if (ALL_WORDS.has(text)) return null;

  const normalized = text.replace(/\s*[-–~]\s*/g, '-');
  const numbers = new Set<number>();
  for (const token of normalized.split(/[,\s;]+/)) {
    if (!token) continue;
    const match = /^(\d+)(?:-(\d+))?$/.exec(token);
    if (!match) {
      throw new LessonSelectionError(`Format pelajaran tidak valid: '${token}' (contoh: all, 1, 1,3, 2-4)`);
    }
    let a = Number(match[1]);
    let b = match[2] !== undefined ? Number(match[2]) : a;
    if (b < a) [a, b] = [b, a];
    if (b - a > 999) throw new LessonSelectionError('Rentang pelajaran terlalu besar.');
    for (let n = a; n <= b; n++) numbers.add(n);
  }
  if (numbers.size === 0) return null;

  if (available) {
    const avail = new Set(available);
    const missing = [...numbers].filter((n) => !avail.has(n)).sort((a, b) => a - b);
    if (missing.length > 0) {
      throw new LessonSelectionError(
        `Pelajaran ${formatLessons(missing)} tidak tersedia. ` +
          `Tersedia: ${avail.size ? formatLessons([...avail]) : '-'} (lihat /lessons, /check)`,
      );
    }
  }
  return [...numbers].sort((a, b) => a - b);
}

// --- Normalisasi arah & mode (port dari kosakata/core/config.py) ---

export class SettingError extends Error {}

const MODE_ALIAS: Record<string, Mode> = {
  ...Object.fromEntries(['type', 'ketik', 'typing', 'tulis'].map((k) => [k, 'type'])),
  ...Object.fromEntries(['choice', 'pilihan', 'pg', 'mc', 'multiple', 'pilgan'].map((k) => [k, 'choice'])),
  ...Object.fromEntries(['flash', 'flashcard', 'kartu', 'card'].map((k) => [k, 'flash'])),
};

const MIXED_WORDS = ['mixed', 'campur', 'acak', 'random', 'both', 'dua'];

/**
 * 'meaning-ja', 'ja-meaning', 'campur' -> \"meaning-ja\" | \"ja-meaning\" | \"mixed\".
 * Hanya nilai baru yang diterima: nilai lama (id-ja, ja-id) sengaja ditolak, tanpa alias.
 */
export function normalizeDirection(value: string): Direction {
  const v = value.trim().toLowerCase();
  if (MIXED_WORDS.includes(v)) return 'mixed';
  if (v === 'meaning-ja' || v === 'ja-meaning') return v;
  throw new SettingError(`Arah tidak valid: '${value}'. Pilih: meaning-ja, ja-meaning, mixed`);
}

/** 'ketik', 'pg', 'kartu' -> "type" | "choice" | "flash". */
export function normalizeMode(value: string): Mode {
  const mode = MODE_ALIAS[value.trim().toLowerCase()];
  if (!mode) throw new SettingError(`Mode tidak valid: '${value}'. Pilih: type, choice, flash`);
  return mode;
}

const LOCALE_ALIAS: Record<string, Locale> = {
  ...Object.fromEntries(['id', 'in', 'idn', 'indo', 'indonesia', 'indonesian'].map((k) => [k, 'id'])),
  ...Object.fromEntries(['en', 'eng', 'english', 'inggris'].map((k) => [k, 'en'])),
};

/** 'id', 'indo', 'indonesia', 'en', 'english' -> "id" | "en". */
export function normalizeLocale(value: string): Locale {
  const locale = LOCALE_ALIAS[value.trim().toLowerCase()];
  if (!locale) throw new SettingError(`Bahasa tidak valid: '${value}'. Pilih: id, en`);
  return locale;
}
