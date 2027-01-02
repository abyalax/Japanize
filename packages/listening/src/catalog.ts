import { type Catalog, ListeningError, type Manifest, SECTIONS, type Track, type TrackMeta } from './types.js';

const TRACK_FILE = /^(minna_shokyu_(\d+)_(\d+))\.(mp3|wav|ogg|m4a)$/i;
const AUDIO_FILE = /\.(mp3|wav|ogg|m4a)$/i;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function parseMeta(id: string, raw: unknown): TrackMeta {
  const fail = (why: string): never => {
    throw new ListeningError(`listening.json, trek "${id}": ${why}`);
  };
  if (!isObject(raw)) return fail('harus berupa objek');
  const { lesson, section, title, transcript, reading, questions } = raw;
  const meta: TrackMeta = {};
  if (lesson !== undefined && lesson !== null) {
    if (!Number.isInteger(lesson) || (lesson as number) < 1) fail('lesson harus bilangan bulat positif');
    meta.lesson = lesson as number;
  }
  if (section !== undefined && section !== null) {
    if (!SECTIONS.includes(section as never)) fail(`section harus salah satu dari ${SECTIONS.join(', ')}`);
    meta.section = section as TrackMeta['section'];
  }
  if (title !== undefined && title !== null) {
    if (!isObject(title) || Object.values(title).some((v) => typeof v !== 'string')) fail('title harus berisi teks id/en/ja');
    meta.title = title as TrackMeta['title'];
  }
  if (transcript !== undefined && transcript !== null) {
    if (typeof transcript !== 'string') fail('transcript harus teks');
    meta.transcript = transcript as string;
  }
  if (reading !== undefined && reading !== null) {
    if (typeof reading !== 'string') fail('reading harus teks');
    meta.reading = reading as string;
  }
  if (questions !== undefined && questions !== null) {
    const valid = (q: unknown) => isObject(q) && typeof q.text === 'string' && typeof q.answer === 'boolean';
    if (!Array.isArray(questions) || !questions.every(valid)) fail('questions harus berisi { text, answer: true/false }');
    meta.questions = questions as TrackMeta['questions'];
  }
  return meta;
}

export function parseManifest(text: string): Manifest {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new ListeningError('listening.json bukan JSON yang valid');
  }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.tracks)) {
    throw new ListeningError('listening.json harus berbentuk { "version": 1, "tracks": { ... } }');
  }
  return { version: 1, tracks: Object.fromEntries(Object.entries(raw.tracks).map(([id, m]) => [id, parseMeta(id, m)])) };
}

/** `files` = path relatif. Urutan hasil: nomor buku, lalu nomor trek. */
export function buildCatalog(files: readonly string[], manifest?: Manifest): Catalog {
  const byId = new Map<string, Track>();
  const warnings: string[] = [];
  for (const file of [...files].sort()) {
    const name = file.slice(file.lastIndexOf('/') + 1);
    const match = TRACK_FILE.exec(name);
    if (!match) {
      if (AUDIO_FILE.test(name)) warnings.push(`Nama file tidak dikenali: ${file}`);
      continue;
    }
    const id = match[1].toLowerCase();
    const existing = byId.get(id);
    if (existing) {
      warnings.push(`Trek ganda ${id}: ${file} diabaikan, memakai ${existing.file}`);
      continue;
    }
    byId.set(id, { id, file, book: Number(match[2]), number: Number(match[3]), ...manifest?.tracks[id] });
  }
  for (const id of Object.keys(manifest?.tracks ?? {})) {
    if (!byId.has(id)) warnings.push(`Ada di listening.json tapi file audionya tidak ada: ${id}`);
  }
  const tracks = [...byId.values()].sort((a, b) => a.book - b.book || a.number - b.number);
  return { tracks, warnings };
}

export interface TrackFilter {
  lesson?: number;
  section?: Track['section'];
}

export function filterTracks(tracks: readonly Track[], filter: TrackFilter): Track[] {
  return tracks.filter(
    (t) => (filter.lesson === undefined || t.lesson === filter.lesson) && (!filter.section || t.section === filter.section),
  );
}

export const MANIFEST_FILE = 'listening.json';

/** Nama file transkrip pendamping sebuah trek, mis. `minna_shokyu_1_001.kanji.txt`. */
export const SIDECAR_FILE = /^(minna_shokyu_\d+_\d+)\.(kanji|kana)\.txt$/i;

/** `texts` = nama file (tanpa folder) -> isi. Transkrip di listening.json lebih diutamakan. */
export function attachTranscripts(tracks: readonly Track[], texts: ReadonlyMap<string, string>): Track[] {
  return tracks.map((t) => {
    const transcript = t.transcript ?? texts.get(`${t.id}.kanji.txt`)?.trim();
    const reading = t.reading ?? texts.get(`${t.id}.kana.txt`)?.trim();
    return { ...t, ...(transcript ? { transcript } : {}), ...(reading ? { reading } : {}) };
  });
}

/** Template manifest; metadata yang belum diketahui diisi null, tidak ditebak. */
export function manifestTemplate(tracks: readonly Track[]): string {
  const entries = tracks.map((t) => [
    t.id,
    { lesson: t.lesson ?? null, section: t.section ?? null, ...(t.title ? { title: t.title } : {}) },
  ]);
  return `${JSON.stringify({ version: 1, tracks: Object.fromEntries(entries) }, null, 2)}\n`;
}
