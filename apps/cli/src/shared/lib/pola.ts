/**
 * Latihan pola kalimat untuk CLI. Sumber data: `<folder data>/kosakata.csv` dan `<folder data>/lesson.json`.
 * Pembuatan soal dan penilaiannya ada di @japanize/sentences (dipakai juga oleh web).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kana } from '@japanize/core';
import {
  DataValidationError,
  judgePola as judge,
  loadKosakataFromCsv,
  loadPolaFromJson,
  type PolaBank,
  PolaError,
  type PolaExercise,
  type PolaGrade,
} from '@japanize/sentences';

export {
  buildPolaSession,
  DEFAULT_POLA_COUNT,
  type PolaBank,
  PolaError,
  type PolaExercise,
  type PolaGrade,
  type PolaSession,
  type PolaSessionOptions,
  type PolaVerdict,
  type Rng,
} from '@japanize/sentences';

const readText = (path: string): string => readFileSync(path, 'utf-8').replace(/^\uFEFF/, '');

/** Muat kosakata CSV dan pola JSON dari folder data. Melempar PolaError bila tidak lengkap atau tidak valid. */
export function loadPolaBank(dataDir: string | null): PolaBank {
  if (!dataDir) throw new PolaError('Folder data belum diatur. Set JAPANIZE_DATA atau jalankan /data <folder>.');
  const csvPath = join(dataDir, 'kosakata.csv');
  const jsonPath = join(dataDir, 'lesson.json');
  if (!existsSync(csvPath)) throw new PolaError(`Tidak menemukan kosakata.csv di ${dataDir}.`);
  if (!existsSync(jsonPath)) throw new PolaError(`Tidak menemukan lesson.json di ${dataDir}.`);
  try {
    return { kosakata: loadKosakataFromCsv(readText(csvPath)), pola: loadPolaFromJson(readText(jsonPath)) };
  } catch (err) {
    if (err instanceof DataValidationError) throw new PolaError(err.message);
    throw err;
  }
}

const KALIMAT_USAGE = 'Pemakaian: /kalimat [id-pola] [jumlah] [-l pelajaran] [-n jumlah]';

export interface PolaArgs {
  polaId?: number;
  count?: number;
  /** hanya pola dengan field `lesson` ini (flag -l, dipakai unit Sentences onboarding) */
  lesson?: number;
}

/**
 * Argumen `/kalimat [id-pola] [jumlah] [-l pelajaran] [-n jumlah]`.
 * Posisional: satu angka = id pola; dua angka = id pola lalu jumlah. `-n` mengisi jumlah tanpa id pola.
 */
export function parsePolaArgs(args: readonly string[]): PolaArgs {
  const toInt = (token: string, what = 'angka'): number => {
    if (!/^\d+$/.test(token)) throw new PolaError(`'${token}' harus berupa ${what}. ${KALIMAT_USAGE}`);
    return Number(token);
  };
  const positional: string[] = [];
  const out: PolaArgs = {};
  const tokens = args.map((a) => a.trim()).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i];
    let inline: string | undefined;
    if (token.startsWith('--') && token.includes('=')) {
      inline = token.slice(token.indexOf('=') + 1);
      token = token.slice(0, token.indexOf('='));
    }
    const flag = token === '-l' || token === '--lesson' ? 'lesson' : token === '-n' || token === '--count' ? 'count' : null;
    if (flag) {
      const value = inline ?? tokens[++i];
      if (value === undefined) throw new PolaError(`Opsi ${token} membutuhkan nilai. ${KALIMAT_USAGE}`);
      const parsed = toInt(value);
      if (flag === 'lesson') out.lesson = parsed;
      else out.count = parsed;
      continue;
    }
    if (token.startsWith('-') && !/^-\d/.test(token)) throw new PolaError(`Opsi tidak dikenal: ${token}. ${KALIMAT_USAGE}`);
    positional.push(token);
  }
  if (positional.length > 2) throw new PolaError(KALIMAT_USAGE);
  if (positional[0] !== undefined) out.polaId = toInt(positional[0]);
  if (positional[1] !== undefined) out.count = toInt(positional[1]);
  return out;
}

/** Normalisasi jawaban Jepang: romaji -> kana, katakana -> hiragana, tanpa spasi/tanda baca. */
export const canonPola = (text: string): string => kana.canonJa(text, { romaji: true });

/** Nilai satu jawaban. Jawaban kosong sebaiknya ditangani pemanggil sebagai "lewati". */
export const judgePola = (exercise: PolaExercise, input: string): PolaGrade => judge(exercise, input, canonPola);
