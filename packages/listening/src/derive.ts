/** Pelajaran dan bagian dibaca dari judul yang diucapkan di awal transkrip; tidak ditebak dari nomor file. */
import { attachTranscripts, buildCatalog, parseManifest } from './catalog.js';
import type { Catalog, Track } from './types.js';

const HEADER = /^\s*第\s*([0-9０-９一二三四五六七八九十]+)\s*課\s*(会話|問題)/;
const KANJI_DIGITS = '一二三四五六七八九';

function toNumber(text: string): number {
  const ascii = text.normalize('NFKC');
  if (/^\d+$/.test(ascii)) return Number(ascii);
  const [tens, ones] = ascii.includes('十') ? ascii.split('十') : [undefined, ascii];
  const digit = (c: string) => KANJI_DIGITS.indexOf(c) + 1;
  return (tens === undefined ? 0 : (digit(tens) || 1) * 10) + (ones ? digit(ones) : 0);
}

const conversation = { id: 'Percakapan', en: 'Conversation', ja: 'かいわ' };
const questions = (n: number) => ({ id: `Soal ${n}`, en: `Questions ${n}`, ja: `もんだい ${n}` });

/**
 * Trek tanpa judul yang mengikuti "問題" dianggap kelanjutan soal pelajaran itu. Nilai yang sudah ada
 * (dari listening.json) tidak ditimpa. `tracks` harus sudah terurut seperti hasil buildCatalog.
 */
export function deriveMeta(tracks: readonly Track[]): Track[] {
  let exercise: { lesson: number; n: number; book: number; number: number } | null = null;
  return tracks.map((t) => {
    const header = t.transcript ? HEADER.exec(t.transcript) : null;
    if (header) {
      const lesson = toNumber(header[1]);
      const isTalk = header[2] === '会話';
      exercise = isTalk ? null : { lesson, n: 1, book: t.book, number: t.number };
      return {
        ...t,
        lesson: t.lesson ?? lesson,
        section: t.section ?? (isTalk ? 'conversation' : 'exercise'),
        title: t.title ?? (isTalk ? conversation : questions(1)),
      };
    }
    // rantai putus bila ada nomor yang hilang
    if (!exercise || !t.transcript || t.book !== exercise.book || t.number !== exercise.number + 1) {
      exercise = null;
      return t;
    }
    exercise = { ...exercise, n: exercise.n + 1, number: t.number };
    return {
      ...t,
      lesson: t.lesson ?? exercise.lesson,
      section: t.section ?? 'exercise',
      title: t.title ?? questions(exercise.n),
    };
  });
}

/** `files` = path relatif, `texts` = nama file transkrip -> isi, `manifest` = isi listening.json. */
export function buildLibrary(files: readonly string[], texts: ReadonlyMap<string, string>, manifest?: string): Catalog {
  const catalog = buildCatalog(files, manifest === undefined ? undefined : parseManifest(manifest));
  return { warnings: catalog.warnings, tracks: deriveMeta(attachTranscripts(catalog.tracks, texts)) };
}
