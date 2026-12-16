/**
 * Membaca file markdown kosakata (Indonesia & Jepang) menjadi Deck.
 * Port dari kosakata/core/loader.py.
 *
 * CATATAN: bagian akses filesystem (findFiles/loadDeck) pakai node:fs — berlaku untuk
 * apps/cli. Saat versi web digarap (Phase web, saat ini "hold"), buat varian loader
 * yang menerima teks langsung (parseSections sudah platform-agnostic) dibaca dari
 * File API / IndexedDB, bukan dari folder.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import type { Card, Deck, Problem } from "@japanize/shared";
import { idVariants, jaVariants, squash } from "./text.js";

const LESSON = /^#\s*Pelajaran\s+(\d+)/i;
const RULE_CHARS = new Set([..."-_=* "]);

export class DataError extends Error {}

/** Ambil baris kata per '# Pelajaran N'. Header '>', aturan '----' dan baris kosong diabaikan. */
export function parseSections(text: string): Map<number, string[]> {
  const lessons = new Map<number, string[]>();
  let current: number | null = null;
  const stripped = text.replace(/^\uFEFF/, "");
  for (const raw of stripped.split(/\r?\n/)) {
    const line = raw.trim();
    const match = LESSON.exec(line);
    if (match) {
      current = Number(match[1]);
      if (!lessons.has(current)) lessons.set(current, []);
      continue;
    }
    const isRuleLine = line.length > 0 && [...line].every((ch) => RULE_CHARS.has(ch));
    if (current === null || !line || line.startsWith(">") || line.startsWith("#") || isRuleLine) {
      continue;
    }
    lessons.get(current)!.push(line);
  }
  return lessons;
}

/** Cari '*Japanese*.md' dan '*Indonesian*.md' di dalam folder. */
export function findFiles(folder: string): { ja: string; idn: string } {
  const files = readdirSync(folder)
    .filter((f) => f.toLowerCase().endsWith(".md"))
    .sort();
  const ja = files.find((f) => /japan|jepang|nihon/i.test(f));
  const idn = files.find((f) => /indonesia/i.test(f));
  if (!ja || !idn) {
    throw new DataError(
      `Tidak menemukan file '*Japanese*.md' dan '*Indonesian*.md' di: ${folder}\n` +
        "Pastikan nama file mengandung 'Japanese' dan 'Indonesian'.",
    );
  }
  return { ja: join(folder, ja), idn: join(folder, idn) };
}

function readTextFile(path: string): string {
  try {
    return readFileSync(path, "utf-8").replace(/^\uFEFF/, "");
  } catch (err) {
    throw new DataError(`Gagal membaca ${basename(path)}: ${(err as Error).message}`);
  }
}

export function makeCard(lesson: number, index: number, jaRaw: string, idRaw: string): Card {
  return {
    lesson,
    index,
    ja: squash(jaRaw),
    idn: squash(idRaw),
    jaVariants: jaVariants(jaRaw),
    idVariants: idVariants(idRaw),
  };
}

export interface LoadDeckOptions {
  /** true (default): pelajaran dg jumlah baris JP != ID dilewati & dicatat di deck.problems. */
  strict?: boolean;
}

/** Muat Deck dari folder berisi dua file markdown. */
export function loadDeck(path: string, options: LoadDeckOptions = {}): Deck {
  const strict = options.strict ?? true;
  let root = path;
  if (statSync(root).isFile()) root = dirname(root);

  const { ja: jaFile, idn: idFile } = findFiles(root);
  const rawJa = parseSections(readTextFile(jaFile));
  const rawId = parseSections(readTextFile(idFile));

  const deck: Deck = {
    root,
    jaFile,
    idFile,
    lessons: new Map(),
    rawJa,
    rawId,
    problems: [],
  };

  const allLessons = new Set([...rawJa.keys(), ...rawId.keys()]);
  for (const number of [...allLessons].sort((a, b) => a - b)) {
    const jaLines = rawJa.get(number) ?? [];
    const idLines = rawId.get(number) ?? [];
    if (jaLines.length === 0 && idLines.length === 0) continue;

    if (jaLines.length !== idLines.length) {
      const note = strict ? "dilewati" : "dipasangkan sebisanya";
      const problem: Problem = {
        lesson: number,
        jaCount: jaLines.length,
        idCount: idLines.length,
        message:
          `Pelajaran ${number}: ${jaLines.length} baris Jepang \u2260 ` +
          `${idLines.length} baris Indonesia (${note})`,
      };
      deck.problems.push(problem);
      if (strict || jaLines.length === 0 || idLines.length === 0) continue;
    }

    const n = Math.min(jaLines.length, idLines.length);
    const cards: Card[] = [];
    for (let i = 0; i < n; i++) {
      cards.push(makeCard(number, i + 1, jaLines[i], idLines[i]));
    }
    deck.lessons.set(number, cards);
  }
  return deck;
}
