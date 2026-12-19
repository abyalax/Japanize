/**
 * Latihan pola kalimat (paket @japanize/sentences) untuk CLI.
 *
 * Sumber data: `<folder data>/kosakata.csv` (kosakata) dan `<folder data>/lesson.json` (pola).
 * Soal dibuat oleh engine (generateSentence), jawaban dinilai terhadap semua kalimat yang sah untuk
 * varian tersebut (buildAnswerKey), lalu dibandingkan setelah normalisasi kana/romaji (kana.canonJa).
 *
 * Modul ini tanpa React/Ink supaya bisa dites langsung dan dipakai ulang oleh layar maupun runner statis.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { kana } from '@japanize/core';
import {
  buildAnswerKey,
  DataValidationError,
  explainConditionalParticles,
  type GeneratedSentence,
  GenerationError,
  generateSentence,
  type KosakataEntry,
  loadKosakataFromCsv,
  loadPolaFromJson,
  type PolaEntry,
} from '@japanize/sentences';

/** Jumlah soal default bila pengguna tidak menyebut jumlah. */
export const DEFAULT_POLA_COUNT = 10;

/** Galat yang pesannya langsung ditampilkan ke pengguna (berbahasa Indonesia). */
export class PolaError extends Error {}

export type Rng = () => number;

export interface PolaBank {
  kosakata: KosakataEntry[];
  pola: PolaEntry[];
}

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

/** Argumen `/kalimat [id-pola] [jumlah]`. Satu angka = id pola; dua angka = id pola lalu jumlah. */
export function parsePolaArgs(args: readonly string[]): { polaId?: number; count?: number } {
  const tokens = args.map((a) => a.trim()).filter(Boolean);
  if (tokens.length > 2) throw new PolaError('Pemakaian: /kalimat [id-pola] [jumlah]');
  const toInt = (token: string): number => {
    if (!/^\d+$/.test(token)) throw new PolaError(`'${token}' harus berupa angka. Pemakaian: /kalimat [id-pola] [jumlah]`);
    return Number(token);
  };
  if (tokens.length === 0) return {};
  if (tokens.length === 1) return { polaId: toInt(tokens[0]) };
  return { polaId: toInt(tokens[0]), count: toInt(tokens[1]) };
}

export interface PolaExercise {
  /** kalimat yang dibuat engine untuk soal ini (kunci utama) */
  sentence: GeneratedSentence;
  /** semua kalimat Jepang yang benar untuk varian ini (termasuk `sentence.sentence`) */
  accepted: readonly string[];
  /** petunjuk arti Indonesia per slot, mis. "subjek = saya · predikat = guru, dosen" */
  prompt: string;
  /** nama pola untuk layar, mis. "pola 3 · tanya identitas" */
  label: string;
}

export interface PolaSession {
  exercises: PolaExercise[];
  /** varian yang tidak bisa dibuat (mis. kategori kosakata belum ada), dengan alasannya */
  skipped: string[];
}

export interface PolaSessionOptions {
  /** batasi ke satu pola; kosong = semua pola */
  polaId?: number;
  /** jumlah soal; kosong/0 = DEFAULT_POLA_COUNT */
  count?: number;
  rng?: Rng;
}

interface UsableVariant {
  pola: PolaEntry;
  variantName: string;
  /** semua kombinasi valid untuk varian ini; disaring per soal lewat `sameMeaning` */
  answerKey: GeneratedSentence[];
}

/**
 * Dua kalimat dianggap sama bila setiap slotnya berisi kata dengan arti Indonesia yang sama.
 * Dengan begitu "saya" tidak menerima "kamu"/"orang itu", dan "peneliti" tidak menerima "guru",
 * sedangkan kata bersinonim dalam satu arti (mis. あのひと dan あのかた untuk "orang itu") tetap diterima.
 */
function sameMeaning(a: GeneratedSentence, b: GeneratedSentence): boolean {
  const fa = a.slotFillers ?? {};
  const fb = b.slotFillers ?? {};
  const names = new Set([...Object.keys(fa), ...Object.keys(fb)]);
  for (const name of names) {
    if (fa[name]?.arti !== fb[name]?.arti) return false;
  }
  return true;
}

/** Kosakata slot sebagai petunjuk arti. Kata Jepangnya sengaja tidak ditampilkan. */
function describeSlots(sentence: GeneratedSentence): string {
  return sentence.tokens
    .filter((t) => t.kind === 'slot' && t.entry)
    .map((t) => `${t.slotName} = ${t.entry?.arti}`)
    .join(' · ');
}

/** Buat soal acak dari pola dan kosakata. Varian yang tidak bisa dibuat dicatat di `skipped`. */
export function buildPolaSession(bank: PolaBank, opts: PolaSessionOptions = {}): PolaSession {
  const rng = opts.rng ?? Math.random;
  const pools = bank.pola.filter((p) => opts.polaId === undefined || p.id === opts.polaId);
  if (pools.length === 0) {
    throw new PolaError(
      opts.polaId === undefined ? 'Belum ada pola di lesson.json.' : `Pola ${opts.polaId} tidak ditemukan di lesson.json.`,
    );
  }

  const skipped: string[] = [];
  const usable: UsableVariant[] = [];
  for (const pola of pools) {
    for (const variantName of Object.keys(pola.variants)) {
      try {
        // Uji satu kali dengan RNG tetap: hanya untuk tahu apakah varian ini bisa dibuat.
        generateSentence(pola, bank.kosakata, { variant: variantName, rng: () => 0 });
      } catch (err) {
        if (err instanceof GenerationError) {
          skipped.push(`pola ${pola.id} varian ${variantName}: ${err.message}`);
          continue;
        }
        throw err;
      }
      let answerKey: GeneratedSentence[] = [];
      try {
        answerKey = buildAnswerKey(pola, variantName, bank.kosakata);
      } catch {
        // Kombinasi terlalu banyak untuk dienumerasi: nilai hanya terhadap kalimat soal itu sendiri.
        answerKey = [];
      }
      usable.push({ pola, variantName, answerKey });
    }
  }
  if (usable.length === 0) {
    throw new PolaError(`Tidak ada varian pola yang bisa dibuat. ${skipped.join(' | ')}`);
  }

  const count = opts.count && opts.count > 0 ? opts.count : DEFAULT_POLA_COUNT;
  const exercises: PolaExercise[] = [];
  for (let i = 0; i < count; i++) {
    const pick = usable[Math.min(Math.floor(rng() * usable.length), usable.length - 1)];
    const sentence = generateSentence(pick.pola, bank.kosakata, { variant: pick.variantName, rng });
    const sameSoal = pick.answerKey.filter((k) => sameMeaning(k, sentence)).map((k) => k.sentence);
    const accepted = sameSoal.includes(sentence.sentence) ? sameSoal : [sentence.sentence, ...sameSoal];
    const label = `pola ${sentence.polaId} · ${sentence.topic.replace(/_/g, ' ')}`;
    exercises.push({ sentence, accepted, prompt: describeSlots(sentence), label });
  }
  return { exercises, skipped };
}

export type PolaVerdict = 'correct' | 'wrong' | 'skipped';

export interface PolaGrade {
  verdict: PolaVerdict;
  given: string;
  /** kalimat kunci untuk soal ini */
  expected: string;
  message: string;
}

/** Normalisasi jawaban Jepang: romaji -> kana, katakana -> hiragana, tanpa spasi/tanda baca. */
export const canonPola = (text: string): string => kana.canonJa(text, { romaji: true });

/** Nilai satu jawaban. Jawaban kosong sebaiknya ditangani pemanggil sebagai "lewati". */
export function judgePola(exercise: PolaExercise, input: string): PolaGrade {
  const given = input.trim();
  const expected = exercise.sentence.sentence;
  const got = canonPola(given);
  if (got !== '' && exercise.accepted.some((a) => canonPola(a) === got)) {
    return { verdict: 'correct', given, expected, message: 'Benar!' };
  }
  const particles = explainConditionalParticles(exercise.sentence).map(
    (p) => `${p.conditional}: partikel ${p.required ? 'dipakai' : 'dihilangkan'}`,
  );
  const rule = particles.length > 0 ? ` Aturan partikel — ${particles.join('; ')}.` : '';
  return { verdict: 'wrong', given, expected, message: `Belum tepat. Kalimat kunci: ${expected}.${rule}` };
}
