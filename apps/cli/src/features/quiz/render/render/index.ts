/**
 * Render teks polos (tanpa warna/Ink) untuk hasil langkah. Mode default runner; `--json` melewati ini.
 * Tujuannya terbaca oleh manusia/agent sekilas; data lengkap selalu ada di mode --json.
 */
import { progressBar } from '@japanize/core';
import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { fmtDateTime, fmtNumber } from '../../../../shared/lib/format';
import { padTerminal, terminalWidth } from '../../../../shared/lib/terminalText';

export type Row = Record<string, string | number | boolean | null | Row[]>;
export type Renderer = (v: Record<string, unknown>) => string[];

export const arr = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);
export const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
export const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0);
export const list = (v: unknown): string => (Array.isArray(v) ? v.join(' / ') : str(v));
export const pct = (v: unknown): string => `${num(v).toFixed(0)}%`;

export const ICON: Record<string, string> = { correct: '✓', close: '≈', wrong: '✗', skipped: '→' };

function sessionLine(s: Row): string {
  const sum = s.summary as Row | null;
  const head = `${fmtDateTime(str(s.startedAt))}  ${DIRECTION_LABEL[s.direction as keyof typeof DIRECTION_LABEL] ?? str(s.direction)} · ${MODE_LABEL[s.mode as keyof typeof MODE_LABEL] ?? str(s.mode)} · pel. ${str(s.lessons)}`;
  return sum ? `${head}  ·  ${num(sum.total)} soal · ${pct(sum.accuracy)} · skor ${fmtNumber(num(sum.points))}` : head;
}

const EMPTY_WEAK = 'Belum ada kata yang salah.';

/** Returns `lines`, or a single indented `emptyText` line when there are none. */
function listOrEmpty(lines: string[], emptyText: string): string[] {
  return lines.length ? lines : [`  ${emptyText}`];
}

// ─── Dispatch ────────────────────────────────────────────────────────────────

const renderers = new Map<unknown, Renderer>([
  ['help', renderHelp],
  ['dashboard', renderDashboard],
  ['words', renderWords],
  ['weak', renderWeak],
  ['stats', renderStats],
  ['history', renderHistory],
  ['settings', renderSettings],
  ['patterns', renderPatterns],
  ['gstats', renderGrammarStats],
]);

export function renderView(v: Record<string, unknown>): string[] {
  const render = renderers.get(v.kind);
  return render ? render(v) : [JSON.stringify(v)];
}

// ─── Help ────────────────────────────────────────────────────────────────────

function renderHelp(v: Record<string, unknown>): string[] {
  const out: string[] = [];
  let lastGroup = '';
  for (const c of arr(v.commands)) {
    const depth = num(c.depth);
    if (depth === 0) {
      if (c.group !== lastGroup) out.push('', `[${str(c.group)}]`);
      lastGroup = str(c.group);
    }
    const alias = arr(c.aliases).length ? `  (alias: ${list(c.aliases)})` : '';
    out.push(`${'  '.repeat(depth + 1)}${str(c.usage)} — ${str(c.summary)}${alias}`);
  }
  return out;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

function dashboardSource(v: Record<string, unknown>, deck: Row | null): string {
  if (v.deckError) return `Galat deck: ${str(v.deckError)}`;
  if (deck) return `Deck termuat dari ${str(deck.root)} (${num(deck.lessons)} pelajaran, ${num(deck.words)} kata)`;
  return `${num(v.lessonCount)} pelajaran, ${num(v.cardCount)} kata (dari database)`;
}

function renderDashboard(v: Record<string, unknown>): string[] {
  const deck = v.deck as Row | null;
  return [
    dashboardSource(v, deck),
    ...arr(deck?.problems).map((p) => `⚠ ${str(p.message)}`),
    `Folder data: ${str(v.dataDir) || '(tidak ada)'}`,
    `Kata jatuh tempo: ${num(v.dueCount)}`,
  ];
}

// ─── Words ───────────────────────────────────────────────────────────────────

function renderLessonIndex(v: Record<string, unknown>): string[] {
  return [
    `Daftar kata (${arr(v.lessons).length} pelajaran, ${num(v.totalWords)} kata)`,
    ...arr(v.lessons).map(
      (s) =>
        `  P${String(s.number).padStart(2)}  ${num(s.cardCount)} kata${
          num(s.userCount) ? `  (+${num(s.userCount)} buatan sendiri)` : ''
        }`,
    ),
  ];
}

function renderWords(v: Record<string, unknown>): string[] {
  if (v.lesson === null) return renderLessonIndex(v);
  if (!v.found) return [`Pelajaran ${num(v.lesson)} tidak ada atau kosong.`];
  const words = arr(v.words);
  const japaneseWidth = Math.max(6, ...words.map((w) => terminalWidth(str(w.ja))));
  return [
    `Daftar kata - Pelajaran ${num(v.lesson)} (${num(v.count)} kata)`,
    ...words.map(
      (w) =>
        `  ${String(w.index).padStart(3)}  ${padTerminal(str(w.ja), japaneseWidth)}  ${str(w.idn)}${w.source === 'user' ? '  *' : ''}`,
    ),
  ];
}

// ─── Weak words / stats ──────────────────────────────────────────────────────

function weakLine(w: Row, japaneseWidth: number, indonesianWidth: number): string {
  const correct = num(w.correct ?? num(w.seen) - num(w.wrong));
  return `  P${num(w.lesson)}  ${padTerminal(str(w.ja), japaneseWidth)}  ${padTerminal(str(w.idn), indonesianWidth)}  salah ${num(w.wrong)} · benar ${correct}`;
}

function weakSection(heading: string, words: Row[]): string[] {
  const japaneseWidth = Math.max(8, ...words.map((w) => terminalWidth(str(w.ja))));
  const indonesianWidth = Math.max(20, ...words.map((w) => terminalWidth(str(w.idn))));
  return [
    heading,
    ...listOrEmpty(
      words.map((w) => weakLine(w, japaneseWidth, indonesianWidth)),
      EMPTY_WEAK,
    ),
  ];
}

function sessionLines(sessions: unknown, emptyText: string): string[] {
  return listOrEmpty(
    arr(sessions).map((s) => `  ${sessionLine(s)}`),
    emptyText,
  );
}

function renderWeak(v: Record<string, unknown>): string[] {
  return weakSection(`Kata lemah (top ${num(v.limit)})`, arr(v.words));
}

function lessonProgressLine(l: Row): string {
  const ratio = num(l.words) ? num(l.started) / num(l.words) : 0;
  const accuracy = num(l.answers) ? pct(l.accuracy) : '–';
  return `  pel. ${String(l.lesson).padEnd(3)}${progressBar(ratio, 20)}  ${num(l.started)}/${num(l.words)} dikerjakan · ${num(l.mastered)} dikuasai  ${accuracy}`;
}

function dayLine(d: Row): string {
  const accuracy = num(d.answers) ? pct(d.accuracy) : '–';
  return `  ${str(d.date).slice(5)}  ${String(num(d.answers)).padStart(3)} jawaban  ${accuracy}  skor ${fmtNumber(num(d.points))}`;
}

function renderStats(v: Record<string, unknown>): string[] {
  const t = v.totals as Row;
  const week = v.week as Row;
  return [
    `${num(t.sessions)} sesi · ${num(t.answers)} jawaban · akurasi ${pct(t.accuracy)} · jatuh tempo ${num(v.dueCount)}`,
    '',
    'Progres per pelajaran',
    ...arr(v.lessons).map(lessonProgressLine),
    '',
    '7 hari terakhir',
    ...arr(week.days).map(dayLine),
    `  ${num(week.activeDays)}/7 hari aktif · ${num(week.answers)} jawaban · akurasi ${pct(week.accuracy)}`,
    '',
    ...weakSection('Kata paling lemah', arr(v.weak)),
    '',
    'Sesi terakhir',
    ...sessionLines(v.sessions, 'Belum ada sesi.'),
  ];
}

// ─── History / settings ──────────────────────────────────────────────────────

function renderHistory(v: Record<string, unknown>): string[] {
  return [`Riwayat sesi (terbaru ${num(v.limit)})`, ...sessionLines(v.sessions, 'Belum ada sesi quiz.')];
}

function renderSettings(v: Record<string, unknown>): string[] {
  return ['Pengaturan', ...Object.entries(v.settings as Row).map(([k, val]) => `  ${k.padEnd(10)} ${str(val)}`)];
}

// ─── Grammar ─────────────────────────────────────────────────────────────────

function patternDetail(p: Row): string[] {
  return [
    `${str(p.title)} (${str(p.level)})`,
    `Rumus: ${str(p.formula)}`,
    '',
    str(p.explanation),
    '',
    'Contoh',
    ...arr(p.examples).map((e) => `  ${str(e.ja)}  —  ${str(e.idn)}`),
  ];
}

function renderPatterns(v: Record<string, unknown>): string[] {
  const pattern = v.pattern as Row | undefined;
  if (pattern) return patternDetail(pattern);
  return [`Pola grammar (${num(v.count)})`, ...arr(v.patterns).map((x) => `  ${str(x.id)} — ${str(x.title)}  ${str(x.formula)}`)];
}

function grammarStatLine(s: Row): string {
  const accuracy = s.accuracy === null ? '  –' : `${String(s.accuracy).padStart(3)}%`;
  return `  ${accuracy}  ${num(s.correct)}/${num(s.seen)}  ${str(s.title)}`;
}

function renderGrammarStats(v: Record<string, unknown>): string[] {
  const mistakes = v.mistakes as Row;
  return [
    'Statistik grammar',
    ...arr(v.patterns).map(grammarStatLine),
    `Kesalahan: ${num(mistakes.total)}`,
    ...arr(v.recent).map((r) => `  ✗ [${str(r.exercise)}] ${str(r.givenText) || '(dilewati)'} → ${str(r.expectedText)}`),
  ];
}
