/**
 * Argumen perintah /quiz dan bantuan menjalankan ulang soal salah.
 * Port dari _parser/_config_from di kosakata/shell/commands/quiz.py.
 */

import { type Question, type QuizConfig, quizConfig, type Rng, shuffle } from '@japanize/core';
import { normalizeDirection, normalizeMode, parseLessons, type Settings } from '@japanize/shared';

/** Salah pakai perintah (pesan berbahasa Indonesia, siap ditampilkan). */
export class UsageError extends Error {}

// --------------------------------------------------------------------------------------
// Kosakata input saat quiz berjalan. Sumber tunggal: dipakai QuizAnswerInput (Ink) dan runner statis
// (static/sessions.ts) supaya perilaku keduanya tidak bisa menyimpang.
// --------------------------------------------------------------------------------------
export const STOP_WORDS: ReadonlySet<string> = new Set(['/stop', '/quit', '/exit', '/q']);
export const SKIP_WORDS: ReadonlySet<string> = new Set(['/skip', '/s', 'skip']);
export const HINT_WORDS: ReadonlySet<string> = new Set(['?', '/hint', '/h']);
export const YES_WORDS: ReadonlySet<string> = new Set(['y', 'ya', '1']);
export const NO_WORDS: ReadonlySet<string> = new Set(['n', 't', 'tidak', '0']);
export const QUIZ_HELP = 'Perintah quiz: ? atau /hint = petunjuk · /skip = lewati · /stop = hentikan (Esc juga menghentikan).';

/** "3" atau "c" -> indeks 0-based; null bila di luar rentang. */
export function parseChoice(raw: string, n: number): number | null {
  if (/^\d+$/.test(raw)) {
    const num = Number(raw);
    return num >= 1 && num <= n ? num - 1 : null;
  }
  if (raw.length === 1 && raw >= 'a' && raw < String.fromCharCode('a'.charCodeAt(0) + n)) {
    return raw.charCodeAt(0) - 'a'.charCodeAt(0);
  }
  return null;
}

interface ParsedArgs {
  spec?: string;
  direction?: string;
  lessons?: string;
  mode?: string;
  count?: number;
  weak: boolean;
  due: boolean;
  shuffle?: boolean;
  typo?: boolean;
  hints?: boolean;
}

const VALUE_FLAGS: Record<string, 'direction' | 'lessons' | 'mode' | 'count'> = {
  '-d': 'direction',
  '--direction': 'direction',
  '-l': 'lessons',
  '--lessons': 'lessons',
  '-m': 'mode',
  '--mode': 'mode',
  '-n': 'count',
  '--count': 'count',
};

const BOOL_FLAGS = new Set(['shuffle', 'typo', 'hints']);

function parseCount(raw: string): number {
  const text = raw.trim().toLowerCase();
  if (text === 'all' || text === 'semua') return 0;
  if (/^-\d+$/.test(text)) throw new UsageError('Jumlah soal tidak boleh negatif.');
  if (!/^\d+$/.test(text)) throw new UsageError(`Jumlah soal harus berupa angka bulat, bukan '${raw}'.`);
  return Number(text);
}

export function parseArgs(args: readonly string[]): ParsedArgs {
  const out: ParsedArgs = { weak: false, due: false };
  for (let i = 0; i < args.length; i++) {
    let arg = args[i];
    let inline: string | undefined;
    if (arg.startsWith('--') && arg.includes('=')) {
      inline = arg.slice(arg.indexOf('=') + 1);
      arg = arg.slice(0, arg.indexOf('='));
    }

    const valueFlag = VALUE_FLAGS[arg];
    if (valueFlag) {
      const value = inline ?? args[++i];
      if (value === undefined) throw new UsageError(`Opsi ${arg} membutuhkan nilai.`);
      if (valueFlag === 'count') out.count = parseCount(value);
      else out[valueFlag] = value;
      continue;
    }
    if (arg === '--weak') {
      out.weak = true;
      continue;
    }
    if (arg === '--due') {
      out.due = true;
      continue;
    }
    const bool = /^--(no-)?([a-z]+)$/.exec(arg);
    if (bool && BOOL_FLAGS.has(bool[2])) {
      out[bool[2] as 'shuffle' | 'typo' | 'hints'] = !bool[1];
      continue;
    }
    if (arg.startsWith('-') && arg.length > 1 && !/^-\d/.test(arg)) {
      throw new UsageError(`Opsi tidak dikenal: ${arg}. Ketik /help untuk contoh.`);
    }
    if (out.spec !== undefined) throw new UsageError(`Argumen berlebih: '${arg}'.`);
    out.spec = arg;
  }
  return out;
}

/**
 * Gabungkan pengaturan aktif + override dari argumen menjadi QuizConfig.
 * Override hanya berlaku untuk satu quiz; pengaturan default tidak diubah.
 */
export function parseQuizArgs(args: readonly string[], settings: Settings, availableLessons: Iterable<number>): QuizConfig {
  const ns = parseArgs(args);
  if (ns.weak && ns.due) throw new UsageError('Pilih salah satu: --weak atau --due, jangan keduanya.');
  return quizConfig({
    direction: ns.direction ? normalizeDirection(ns.direction) : settings.direction,
    locale: settings.locale,
    lessons: parseLessons(ns.lessons || ns.spec || settings.lessons, availableLessons),
    mode: ns.mode ? normalizeMode(ns.mode) : settings.mode,
    count: ns.count ?? settings.count,
    shuffle: ns.shuffle ?? settings.shuffle,
    weak: ns.weak,
    due: ns.due,
    typo: ns.typo ?? settings.typo,
    hints: ns.hints ?? settings.hints,
    choices: settings.choices,
  });
}

/** Soal untuk mengulang kata yang salah: diacak ulang bila pengaturan shuffle aktif. */
export function retryQuestions(wrong: readonly Question[], config: QuizConfig, rng: Rng = Math.random): Question[] {
  return config.shuffle ? shuffle([...wrong], rng) : [...wrong];
}
