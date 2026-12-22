#!/usr/bin/env node
// Catatan Obsidian (.md) -> data/grammar.json + data/lesson.json.
// Pakai: pnpm notes:check --notes <folder>   (hanya memeriksa)
//        pnpm notes:build --notes <folder>   (menulis JSON + _Indeks Catatan.md)
// Opsi: --data <folder> (bawaan: data/), --repo <root> (bawaan: root repo ini).
// Folder catatan juga bisa diatur lewat env JAPANIZE_NOTES (bawaan: notes/).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i < 0 ? d : process.argv[i + 1];
};
const repo = resolve(arg('repo', fileURLToPath(new URL('..', import.meta.url))));
const data = resolve(arg('data', join(repo, 'data')));
const notes = resolve(arg('notes', process.env.JAPANIZE_NOTES ?? 'notes'));
const lib = (p) => import(pathToFileURL(join(repo, 'packages', p)).href);
const { loadGrammarFromJson, canonSentence, matchesPattern } = await lib('grammar/src/index.ts');
const { loadPolaFromJson } = await lib('sentences/src/data.ts');
const { loadDeck } = await lib('core/src/vocabulary/loader.ts');
const { parseCsvLine } = await lib('shared/src/csv/index.ts');

const errors = [],
  warnings = [];
const unmatched = [];
const SPLIT = /[\s\u3000、。？！?!.,]+/;
const PARTICLES = new Set('は が を に へ で と も の か から まで や ね よ'.split(' '));
const EXTRA = new Set('です ですか じゃ では ありません じゃありません ではありません はい いいえ'.split(' '));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (s) =>
  s
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/[*`]/g, '')
    .trim();
const read = (p) =>
  readFileSync(p, 'utf-8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');

// ---------- kosakata ----------
const csvLines = read(join(data, 'kosakata.csv'))
  .split('\n')
  .filter((line) => line.trim());
const malformedCsvRows = csvLines.slice(1).flatMap((line, index) => {
  const columns = parseCsvLine(line).length;
  return columns === 7
    ? []
    : [
        `
kosakata.csv 
Baris ${index + 2}: jumlah kolom tidak sesuai (expected 7, got ${columns})
      `,
      ];
});
errors.push(...malformedCsvRows);
try {
  loadDeck(data);
} catch (e) {
  // Structural row errors are already reported above, including every bad row.
  if (!malformedCsvRows.length) errors.push(`kosakata.csv: ${e.message}`);
}
const vocab = new Map(); // kata -> bab terkecil
for (const line of read(join(data, 'kosakata.csv'))
  .split('\n')
  .slice(1)
  .filter((l) => l.trim())) {
  const row = parseCsvLine(line);
  // Ignore invalid rows here too: loadDeck reports the CSV error, and malformed
  // fields must not accidentally become valid vocabulary entries (e.g. lesson=NaN).
  if (row.length !== 7) continue;
  const [, word = '', category, , , lesson] = row;
  const base = word.replace(/[～\s]/g, '');
  const forms = base.split(/[（）]/).filter(Boolean);
  if (category === 'verb')
    for (const f of [...forms])
      if (f.endsWith('ます')) for (const end of ['ました', 'ません', 'ませんでした']) forms.push(f.slice(0, -2) + end);
  for (const f of forms) vocab.set(f, Math.min(Number(lesson), vocab.get(f) ?? Infinity));
}

// ---------- markdown ----------
const files = [];
function parseNote(file) {
  const text = read(join(notes, file));
  const fm = /^---\n([\s\S]*?)\n---/.exec(text)?.[1];
  if (fm === undefined) return []; // file tanpa properties (mis. indeks) dilewati
  const bab = Number(/^lesson:\s*(\d+)/m.exec(fm)?.[1]);
  if (!bab) {
    errors.push(`${file}: properties tidak punya "lesson: <angka>"`);
    return [];
  }
  const jlpt = /^jlpt:\s*(N[1-5])\s*$/m.exec(fm)?.[1] ?? 'N5';
  const introduces = (/^introduces:\s*\[(.*)\]/m.exec(fm)?.[1] ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  files.push({ file, bab, introduces });
  const fileMeta = { bab, jlpt };
  return text
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [head, ...lines] = block.split('\n');
      const where = `${file} / ${head.trim()}`;
      let meta;
      try {
        meta = JSON.parse(/%% japanize\n([\s\S]*?)\n%%/.exec(block)[1]);
      } catch {
        errors.push(`${where}: blok "%% japanize" tidak ada atau JSON rusak`);
        return null;
      }
      const p = {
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
        const m = /^\*\*(Pola|Contoh|Catatan)\*\*\s*$/.exec(line);
        if (m) {
          section = m[1];
          continue;
        }
        if (line.startsWith('%%')) {
          section = '';
          continue;
        }
        const bullet = /^- (.+)$/.exec(line)?.[1];
        if (section === 'Pola' && bullet) p.pola.push(plain(bullet).split(SPLIT).filter(Boolean));
        else if (section === 'Catatan' && bullet) {
          p.catatan.push(plain(bullet));
          p.rawCatatan.push(bullet);
        } else if (section === 'Contoh') {
          if (bullet) p.contoh.push({ ja: plain(bullet), id: [] });
          else if (/^\s+[^\s-]/.test(line) && p.contoh.length)
            p.contoh.at(-1).id.push(
              ...plain(line)
                .split(' / ')
                .map((s) => s.trim()),
            );
          // sub-bullet = catatan per kalimat, hanya untuk dibaca di Obsidian
        }
      }
      for (const k of ['Pola', 'Contoh']) if (!p[k.toLowerCase()].length) errors.push(`${where}: bagian ${k} kosong`);
      return p;
    })
    .filter(Boolean);
}

const slotName = (t) => /^\{(\w+)\}$/.exec(t)?.[1];
const points = readdirSync(notes)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .flatMap(parseNote)
  .sort((a, b) => a.bab - b.bab);

// introduces: satu item hanya boleh diperkenalkan di satu lesson
const owner = new Map();
for (const f of files)
  for (const item of f.introduces) {
    if (owner.has(item)) errors.push(`introduces: "${item}" ada di ${owner.get(item).file} dan ${f.file}`);
    else owner.set(item, f);
  }
const heading = new Map(); // item -> { file, title }
for (const p of points)
  for (const c of p.rawCatatan) {
    const item = /^\*\*(.+?)\*\*/.exec(c)?.[1];
    if (!item || c.includes('Lihat [[')) continue;
    const own = owner.get(item);
    if (!own) warnings.push(`${p.where}: "${item}" dijelaskan tetapi belum ada di introduces`);
    else if (own.bab < p.bab) errors.push(`${p.where}: "${item}" sudah dijelaskan di ${own.file}; tulis "Lihat [[...]]"`);
    else if (own.file === p.file && !heading.has(item)) heading.set(item, p);
  }

const jsonOr = (name) => (existsSync(join(data, name)) ? JSON.parse(read(join(data, name))) : []);
const grammar = jsonOr('grammar.json');
const lesson = jsonOr('lesson.json');

for (const p of points) {
  const { id, level = p.jlpt, pola_id, topic, slots = {} } = p.meta;
  if (!id || !p.pola.length) {
    errors.push(`${p.where}: "id" atau Pola belum ada`);
    continue;
  }

  // kosakata: tidak boleh dari bab berikutnya
  for (const c of p.contoh)
    for (const t of c.ja.split(SPLIT).filter(Boolean)) {
      if (PARTICLES.has(t) || EXTRA.has(t)) continue;
      const at = vocab.get(t);
      if (at === undefined && t.endsWith('さん')) continue; // nama orang
      if (at === undefined) unmatched.push(`${p.where}: "${t}"`);
      else if (at > p.bab) errors.push(`${p.where}: "${t}" baru diajarkan di lesson ${at}`);
    }

  // grammar.json
  const signature = `^(?:${p.pola.map((ts) => ts.map((t) => (slotName(t) ? '.+' : esc(canonSentence(t)))).join('')).join('|')})$`;
  const examples = p.contoh.map((c) => {
    if (!c.id.length) errors.push(`${p.where}: "${c.ja}" belum punya terjemahan`);
    return {
      ja: c.ja,
      idn: c.id[0] ?? '',
      tokens: c.ja.split(SPLIT).filter(Boolean),
      ...(c.id.length > 1 ? { idAnswers: c.id.slice(1) } : {}),
    };
  });
  const g = grammar.find((x) => x.id === id);
  const merged = [...(g?.examples ?? [])]; // contoh lama tetap di posisinya
  for (const e of examples) {
    const i = merged.findIndex((o) => canonSentence(o.ja) === canonSentence(e.ja));
    if (i < 0) merged.push(e);
    else merged[i] = { ...merged[i], ...e };
  }
  const next = {
    id,
    title: p.title,
    level,
    formula: p.pola.map((ts) => ts.map((t) => slotName(t) ?? t).join(' + ')).join(' / '),
    explanation: p.catatan.filter((c) => !c.startsWith('Lihat ')).join(' ') || g?.explanation || '',
    signature,
    examples: merged,
  };
  if (g && !merged.every((e) => matchesPattern(next, e.ja))) next.signature = `(?:${signature})|(?:${g.signature})`;
  if (g) Object.assign(g, next);
  else grammar.push(next);

  // lesson.json: hanya bila ada pola_id dan semua {slot} punya kategori
  if (pola_id === undefined) continue;
  const used = {},
    variants = {};
  p.pola.forEach((ts, i) => {
    if (!ts.every((t) => !slotName(t) || slots[slotName(t)])) return;
    variants[`v${i + 1}`] = {
      structure: ts.map((t, n) => {
        const s = slotName(t);
        if (s) {
          used[s] = Array.isArray(slots[s]) ? { category: slots[s] } : slots[s];
          return { slot: s };
        }
        if (PARTICLES.has(t)) return { particle: t };
        return n === ts.length - 1 && /^(です|じゃ|では)/.test(t) ? { ending: t } : { fixed: t };
      }),
    };
  });
  if (!Object.keys(variants).length) {
    warnings.push(`${p.where}: tidak masuk lesson.json (slot belum lengkap)`);
    continue;
  }
  const entry = { id: pola_id, topic, lesson: p.bab, slots: used, variants };
  const at = lesson.findIndex((x) => x.id === pola_id);
  if (at < 0) lesson.push(entry);
  else if (lesson[at].topic === topic) lesson[at] = entry;
  else errors.push(`${p.where}: pola_id ${pola_id} sudah dipakai topik "${lesson[at].topic}"`);
}

const out = { 'grammar.json': JSON.stringify(grammar, null, 2), 'lesson.json': JSON.stringify(lesson, null, 2) };
for (const [name, load] of [
  ['grammar.json', loadGrammarFromJson],
  ['lesson.json', loadPolaFromJson],
])
  try {
    load(out[name]);
  } catch (e) {
    errors.push(e.message);
  }

for (const w of warnings) console.log(`PERINGATAN ${w}`);
if (unmatched.length) {
  console.log(`UNMATCHED (${unmatched.length}):`);
  for (const item of unmatched) console.log(`  ${item}`);
}
for (const e of errors) console.log(`Validation Fail ${e}`);
console.log(`${points.length} poin, grammar ${grammar.length} pola, lesson ${lesson.length} pola, ${errors.length} error`);
if (errors.length) process.exit(1);
if (process.argv.includes('--write')) {
  const rows = [...heading].map(([item, p]) => `| ${item} | [[${p.file.replace(/\.md$/, '')}#${p.where.split(' / ')[1]}]] |`);
  writeFileSync(join(notes, '_Indeks Catatan.md'), `| item | dijelaskan di |\n| --- | --- |\n${rows.join('\n')}\n`);
}
if (process.argv.includes('--write'))
  for (const [name, text] of Object.entries(out)) writeFileSync(join(data, name), `${text}\n`);
