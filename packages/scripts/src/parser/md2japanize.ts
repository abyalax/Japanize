#!/usr/bin/env node
// Catatan Obsidian (.md) -> data/grammar.json + data/lesson.json.
// Pakai: pnpm notes:check --notes <folder>   (hanya memeriksa)
//        pnpm notes:build --notes <folder>   (menulis JSON + _Indeks Catatan.md)
// Opsi: --data <folder> (bawaan: data/), --repo <root> (bawaan: root repo ini).
// Folder catatan juga bisa diatur lewat env JAPANIZE_NOTES (bawaan: notes/).

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

interface NoteMeta {
  id?: string;
  level?: string;
  pola_id?: string;
  topic?: string;
  slots?: Record<string, SlotDefinition>;
}

type SlotDefinition =
  | string[]
  | {
      category: string[];
      [key: string]: unknown;
    }
  | {
      category: string;
      [key: string]: unknown;
    };

interface NoteFile {
  file: string;
  bab: number;
  introduces: string[];
}

interface NoteExample {
  ja: string;
  id: string[];
}

interface ParsedPoint {
  where: string;
  file: string;
  bab: number;
  jlpt: string;
  meta: NoteMeta;
  title: string;
  pola: string[][];
  contoh: NoteExample[];
  catatan: string[];
  rawCatatan: string[];
}

interface GrammarExample {
  ja: string;
  idn: string;
  tokens: string[];
  idAnswers?: string[];
  [key: string]: unknown;
}

interface GrammarEntry {
  id: string;
  title: string;
  level: string;
  formula: string;
  explanation: string;
  signature: string;
  examples: GrammarExample[];
  [key: string]: unknown;
}

interface LessonStructureItem {
  slot: string;
}
interface ParticleStructureItem {
  particle: string;
}
interface EndingStructureItem {
  ending: string;
}
interface FixedStructureItem {
  fixed: string;
}

type StructureItem = LessonStructureItem | ParticleStructureItem | EndingStructureItem | FixedStructureItem;

interface LessonVariant {
  structure: StructureItem[];
}

interface LessonEntry {
  id: string;
  topic?: string;
  lesson: number;
  slots: Record<string, SlotDefinition>;
  variants: Record<string, LessonVariant>;
  [key: string]: unknown;
}

interface GrammarModule {
  loadGrammarFromJson(json: string): unknown;
  canonSentence(sentence: string): string;
  matchesPattern(grammar: GrammarEntry, sentence: string): boolean;
}

interface SentencesModule {
  loadPolaFromJson(json: string): unknown;
}

interface VocabularyModule {
  loadDeck(directory: string): unknown;
}

interface CsvModule {
  parseCsvLine(line: string): string[];
}

const arg = (key: string, defaultValue: string): string => {
  const index = process.argv.indexOf(`--${key}`);
  return index < 0 ? defaultValue : (process.argv[index + 1] ?? defaultValue);
};

const repo = resolve(arg('repo', resolve(process.cwd(), '../../')));
const data = resolve(arg('data', join(repo, 'data')));
const notes = resolve(arg('notes', join(repo, process.env.JAPANIZE_NOTES ?? 'notes')));

const lib = (path: string): Promise<unknown> => import(pathToFileURL(join(repo, path)).href);

const [grammarModule, sentencesModule, vocabularyModule, csvModule] = await Promise.all([
  lib('packages/grammar/src/index.ts'),
  lib('packages/sentences/src/data.ts'),
  lib('packages/core/src/vocabulary/loader.ts'),
  lib('packages/shared/src/csv/index.ts'),
]);

const { loadGrammarFromJson, canonSentence, matchesPattern } = grammarModule as GrammarModule;
const { loadPolaFromJson } = sentencesModule as SentencesModule;
const { loadDeck } = vocabularyModule as VocabularyModule;
const { parseCsvLine } = csvModule as CsvModule;

const errors: string[] = [];
const warnings: string[] = [];
const unmatched: string[] = [];

const SPLIT = /[\s\u3000、。？！?!.,]+/;
const PARTICLES = new Set('は が を に へ で と も の か から まで や ね よ'.split(' '));
const EXTRA = new Set('です ですか じゃ では ありません じゃありません ではありません はい いいえ'.split(' '));

const esc = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const plain = (value: string): string =>
  value
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/[*`]/g, '')
    .trim();

const read = (path: string): string =>
  readFileSync(path, 'utf-8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// ---------- kosakata ----------

const csvLines = read(join(data, 'kosakata.csv'))
  .split('\n')
  .filter((line) => line.trim());

const malformedCsvRows = csvLines.slice(1).flatMap((line, index) => {
  const columns = parseCsvLine(line).length;

  return columns === 7
    ? []
    : [
        `kosakata.csv
Baris ${index + 2}: jumlah kolom tidak sesuai (expected 7, got ${columns})`,
      ];
});

errors.push(...malformedCsvRows);

try {
  loadDeck(data);
} catch (error) {
  // Structural row errors are already reported above, including every bad row.
  if (!malformedCsvRows.length) {
    errors.push(`kosakata.csv: ${errorMessage(error)}`);
  }
}

const vocab = new Map<string, number>();

for (const line of read(join(data, 'kosakata.csv'))
  .split('\n')
  .slice(1)
  .filter((entry) => entry.trim())) {
  const row = parseCsvLine(line);

  // Ignore invalid rows here too: loadDeck reports the CSV error, and malformed
  // fields must not accidentally become valid vocabulary entries (e.g. lesson=NaN).
  if (row.length !== 7) continue;

  const [, word = '', category, , , lesson] = row;
  const base = word.replace(/[～\s]/g, '');
  const forms = base.split(/[（）]/).filter(Boolean);
  forms.push(...forms.map((form) => form.replace(/［[^］]*］/g, '')));

  if (category === 'verb') {
    for (const form of [...forms]) {
      if (form.endsWith('ます')) {
        forms.push(`${form.slice(0, -2)}ましょう`);

        for (const ending of ['ました', 'ません', 'ませんでした']) {
          forms.push(form.slice(0, -2) + ending);
        }
      }
    }
  } else if (category === 'adjective_i') {
    for (const form of [...forms]) {
      if (form.endsWith('い')) {
        const stem = form.slice(0, -1);
        forms.push(`${stem}くない`, `${stem}くなかった`);
      }
    }
  }

  for (const form of forms) {
    vocab.set(form, Math.min(Number(lesson), vocab.get(form) ?? Infinity));
  }
}

// ---------- markdown ----------

const files: NoteFile[] = [];

function parseNote(file: string): ParsedPoint[] {
  const content = read(join(notes, file));
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(content)?.[1];

  // File tanpa properties (mis. indeks) dilewati.
  if (frontmatter === undefined) return [];

  const bab = Number(/^lesson:\s*(\d+)/m.exec(frontmatter)?.[1]);

  if (!bab) {
    errors.push(`${file}: properties tidak punya "lesson: <angka>"`);
    return [];
  }

  const jlpt = /^jlpt:\s*(N[1-5])\s*$/m.exec(frontmatter)?.[1] ?? 'N5';
  const introducesMatch = /^introduces:[ \t]*(.*)$/m.exec(frontmatter);
  const introducesValue = introducesMatch?.[1]?.trim() ?? '';
  let introduceItems: string[] = [];

  if (introducesValue.startsWith('[')) {
    introduceItems = (introducesValue.match(/^\[(.*)\]$/)?.[1] ?? '').split(',');
  } else if (introducesValue === '' && introducesMatch?.index !== undefined) {
    const afterIntroduces = frontmatter.slice(introducesMatch.index + introducesMatch[0].length);

    for (const line of afterIntroduces.split('\n')) {
      if (/^\S[^:]*:/.test(line)) break;

      const item = /^\s+-\s*(.*?)\s*$/.exec(line)?.[1];

      if (item) introduceItems.push(item);
    }
  } else if (introducesValue) {
    introduceItems = [introducesValue];
  }

  const introduces = introduceItems.map((item) => item.trim().replace(/^(?:"(.*)"|'(.*)')$/, '$1$2')).filter(Boolean);

  files.push({ file, bab, introduces });

  const fileMeta = { bab, jlpt };

  return content
    .split(/^## /m)
    .slice(1)
    .map((block): ParsedPoint | null => {
      const [head = '', ...lines] = block.split('\n');
      const where = `${file} / ${head.trim()}`;

      let meta: NoteMeta;

      try {
        const rawMeta = /%% japanize\n([\s\S]*?)\n%%/.exec(block)?.[1];

        if (rawMeta === undefined) {
          throw new Error('blok "%% japanize" tidak ditemukan');
        }

        meta = JSON.parse(rawMeta) as NoteMeta;
      } catch {
        errors.push(`${where}: blok "%% japanize" tidak ada atau JSON rusak`);
        return null;
      }

      const point: ParsedPoint = {
        where,
        file,
        bab,
        jlpt: fileMeta.jlpt,
        meta,
        title: head.replace(/^[\d.]+\s*/, '').trim(),
        pola: [],
        contoh: [],
        catatan: [],
        rawCatatan: [],
      };

      let section = '';

      for (const line of lines) {
        const sectionMatch = /^\*\*(Pola|Contoh|Catatan)\*\*\s*$/.exec(line);

        if (sectionMatch) {
          section = sectionMatch[1] ?? '';
          continue;
        }

        if (line.startsWith('%%')) {
          section = '';
          continue;
        }

        const bullet = /^- (.+)$/.exec(line)?.[1];

        if (section === 'Pola' && bullet) {
          point.pola.push(plain(bullet).split(SPLIT).filter(Boolean));
        } else if (section === 'Catatan' && bullet) {
          point.catatan.push(plain(bullet));
          point.rawCatatan.push(bullet);
        } else if (section === 'Contoh') {
          if (bullet) {
            point.contoh.push({ ja: plain(bullet), id: [] });
          } else if (/^\s+[^\s-]/.test(line) && point.contoh.length) {
            point.contoh.at(-1)?.id.push(
              ...plain(line)
                .split(' / ')
                .map((item) => item.trim()),
            );
          }
          // Sub-bullet = catatan per kalimat, hanya untuk dibaca di Obsidian.
        }
      }

      for (const sectionName of ['Pola', 'Contoh'] as const) {
        if (!point[sectionName.toLowerCase() as 'pola' | 'contoh'].length) {
          errors.push(`${where}: bagian ${sectionName} kosong`);
        }
      }

      return point;
    })
    .filter((point): point is ParsedPoint => point !== null);
}

const slotName = (token: string): string | undefined => /^\{(\w+)\}$/.exec(token)?.[1];

function introducedAtForToken(token: string): number | undefined {
  const exact = vocab.get(token);

  if (exact !== undefined) return exact;

  for (const ending of ['ではありませんでした', 'じゃありませんでした', 'ではありません', 'じゃありません', 'でした', 'です']) {
    if (token.endsWith(ending)) {
      const base = vocab.get(token.slice(0, -ending.length));

      if (base !== undefined) return base;
    }
  }

  if (token.endsWith('ましょう')) {
    return vocab.get(`${token.slice(0, -4)}ます`);
  }

  if (token.endsWith('くない')) {
    return vocab.get(`${token.slice(0, -3)}い`);
  }

  return undefined;
}

const points: ParsedPoint[] = readdirSync(notes)
  .filter((file) => file.endsWith('.md'))
  .sort((a, b) => a.localeCompare(b))
  .flatMap(parseNote)
  .sort((a, b) => a.bab - b.bab);

// introduces: satu item hanya boleh diperkenalkan di satu lesson.
const owner = new Map<string, NoteFile>();

for (const file of files) {
  for (const item of file.introduces) {
    if (owner.has(item)) {
      errors.push(`introduces: "${item}" ada di ${owner.get(item)?.file} dan ${file.file}`);
    } else {
      owner.set(item, file);
    }
  }
}

const heading = new Map<string, ParsedPoint>();

for (const point of points) {
  for (const note of point.rawCatatan) {
    const item = /^\*\*(.+?)\*\*/.exec(note)?.[1];

    if (!item || note.includes('Lihat [[')) continue;

    const introducingFile = owner.get(item);

    if (!introducingFile) {
      warnings.push(`${point.where}: "${item}" dijelaskan tetapi belum ada di introduces`);
    } else if (introducingFile.bab < point.bab) {
      errors.push(`${point.where}: "${item}" sudah dijelaskan di ${introducingFile.file}; tulis "Lihat [[...]]"`);
    } else if (introducingFile.file === point.file && !heading.has(item)) {
      heading.set(item, point);
    }
  }
}

function jsonOr<T>(name: string): T[] {
  const path = join(data, name);
  return existsSync(path) ? (JSON.parse(read(path)) as T[]) : [];
}

const grammar = jsonOr<GrammarEntry>('grammar.json');
const lesson = jsonOr<LessonEntry>('lesson.json');

for (const point of points) {
  const { id, level = point.jlpt, pola_id, topic, slots = {} } = point.meta;

  if (!id || !point.pola.length) {
    errors.push(`${point.where}: "id" atau Pola belum ada`);
    continue;
  }

  // Kosakata: tidak boleh dari bab berikutnya.
  for (const example of point.contoh) {
    for (const token of example.ja.split(SPLIT).filter(Boolean)) {
      if (PARTICLES.has(token) || EXTRA.has(token)) continue;

      const introducedAt = introducedAtForToken(token);

      if (introducedAt === undefined && token.endsWith('さん')) {
        continue;
      }

      if (introducedAt === undefined) {
        unmatched.push(`${point.where}: "${token}"`);
      } else if (introducedAt > point.bab) {
        errors.push(`${point.where}: "${token}" baru diajarkan di lesson ${introducedAt}`);
      }
    }
  }

  // grammar.json
  const signature = `^(?:${point.pola
    .map((tokens) => tokens.map((token) => (slotName(token) ? '.+' : esc(canonSentence(token)))).join(''))
    .join('|')})$`;

  const examples: GrammarExample[] = point.contoh.map((example) => {
    if (!example.id.length) {
      errors.push(`${point.where}: "${example.ja}" belum punya terjemahan`);
    }

    return {
      ja: example.ja,
      idn: example.id[0] ?? '',
      tokens: example.ja.split(SPLIT).filter(Boolean),
      ...(example.id.length > 1 ? { idAnswers: example.id.slice(1) } : {}),
    };
  });

  const grammarEntry = grammar.find((entry) => entry.id === id);
  const merged = [...(grammarEntry?.examples ?? [])];

  // Contoh lama tetap di posisinya.
  for (const example of examples) {
    const index = merged.findIndex((existing) => canonSentence(existing.ja) === canonSentence(example.ja));

    if (index < 0) {
      merged.push(example);
    } else {
      merged[index] = { ...merged[index], ...example };
    }
  }

  const next: GrammarEntry = {
    id,
    title: point.title,
    level,
    formula: point.pola.map((tokens) => tokens.map((token) => slotName(token) ?? token).join(' + ')).join(' / '),
    explanation: point.catatan.filter((note) => !note.startsWith('Lihat ')).join(' ') || grammarEntry?.explanation || '',
    signature,
    examples: merged,
  };

  if (grammarEntry && !merged.every((example) => matchesPattern(next, example.ja))) {
    next.signature = `(?:${signature})|(?:${grammarEntry.signature})`;
  }

  if (grammarEntry) {
    Object.assign(grammarEntry, next);
  } else {
    grammar.push(next);
  }

  // lesson.json: hanya bila ada pola_id dan semua {slot} punya kategori.
  if (pola_id === undefined) continue;

  const used: Record<string, SlotDefinition> = {};
  const variants: Record<string, LessonVariant> = {};

  point.pola.forEach((tokens, index) => {
    if (!tokens.every((token) => !slotName(token) || slots[slotName(token) as string])) {
      return;
    }

    variants[`v${index + 1}`] = {
      structure: tokens.map((token, tokenIndex): StructureItem => {
        const slot = slotName(token);

        if (slot) {
          const definition = slots[slot];

          if (definition === undefined) {
            throw new Error(`Slot "${slot}" tidak ditemukan pada ${point.where}`);
          }

          used[slot] = Array.isArray(definition) ? { category: definition } : definition;

          return { slot };
        }

        if (PARTICLES.has(token)) {
          return { particle: token };
        }

        return tokenIndex === tokens.length - 1 && /^(です|じゃ|では)/.test(token) ? { ending: token } : { fixed: token };
      }),
    };
  });

  if (!Object.keys(variants).length) {
    warnings.push(`${point.where}: tidak masuk lesson.json (slot belum lengkap)`);
    continue;
  }

  const entry: LessonEntry = {
    id: pola_id,
    topic,
    lesson: point.bab,
    slots: used,
    variants,
  };

  const lessonIndex = lesson.findIndex((existing) => existing.id === pola_id);

  if (lessonIndex < 0) {
    lesson.push(entry);
  } else if (lesson[lessonIndex]?.topic === topic) {
    lesson[lessonIndex] = entry;
  } else {
    errors.push(`${point.where}: pola_id ${pola_id} sudah dipakai topik "${lesson[lessonIndex]?.topic}"`);
  }
}

const out: Record<string, string> = {
  'grammar.json': JSON.stringify(grammar, null, 2),
  'lesson.json': JSON.stringify(lesson, null, 2),
};

for (const [name, load] of [
  ['grammar.json', loadGrammarFromJson],
  ['lesson.json', loadPolaFromJson],
] as const) {
  try {
    load(out[name] ?? '');
  } catch (error) {
    errors.push(errorMessage(error));
  }
}

for (const warning of warnings) {
  console.log(`PERINGATAN ${warning}`);
}

if (unmatched.length) {
  console.log(`UNMATCHED (${unmatched.length}):`);

  for (const item of unmatched) {
    console.log(`  ${item}`);
  }
}

for (const error of errors) {
  console.log(`Validation Fail ${error}`);
}

console.log(`${points.length} poin, grammar ${grammar.length} pola, lesson ${lesson.length} pola, ${errors.length} error`);

if (errors.length) {
  process.exit(1);
}

if (process.argv.includes('--write')) {
  const rows = [...heading].map(
    ([item, point]) => `| ${item} | [[${point.file.replace(/\.md$/, '')}#${point.where.split(' / ')[1]}]] |`,
  );

  writeFileSync(join(notes, '_Indeks Catatan.md'), `| item | dijelaskan di |\n| --- | --- |\n${rows.join('\n')}\n`);

  for (const [name, content] of Object.entries(out)) {
    writeFileSync(join(data, name), `${content}\n`);
  }
}
