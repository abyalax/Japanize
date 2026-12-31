/**
 * Persistensi Grammar Engine (P2): database pola + contoh (P2.1), statistik per pola dan
 * log kesalahan (P2.4.1).
 */
import { createHash } from 'node:crypto';
import type {
  GrammarExample,
  GrammarExerciseKind,
  GrammarLevel,
  GrammarMistake,
  GrammarMistakeKind,
  GrammarPattern,
  PatternStat,
  Verdict,
} from '@japanize/shared';
import type { DB } from '../client.js';

// ---------------------------------------------------------------- pola & contoh (P2.1)

const SEED_HASH_KEY = 'grammar_seed_hash';

function hashPatterns(patterns: readonly GrammarPattern[]): string {
  return createHash('sha256').update(JSON.stringify(patterns)).digest('hex');
}

/**
 * Sinkronkan seed pola ke SQLite. Idempotent: bila isi seed tidak berubah sejak sinkron terakhir
 * (hash di tabel meta), tidak ada yang ditulis. Pola yang hilang dari seed ikut dihapus
 * (contohnya ikut terhapus lewat ON DELETE CASCADE); statistik & log kesalahan tetap tersimpan.
 * @returns true bila ada yang ditulis.
 */
export function seedGrammar(db: DB, patterns: readonly GrammarPattern[]): boolean {
  const hash = hashPatterns(patterns);
  const current = db.prepare('SELECT value FROM meta WHERE key = ?').get(SEED_HASH_KEY) as { value: string } | undefined;
  const hasRows = (db.prepare('SELECT COUNT(*) AS n FROM grammar_patterns').get() as { n: number }).n > 0;
  if (current?.value === hash && hasRows) return false;

  const tx = db.transaction(() => {
    const upsertPattern = db.prepare(
      `INSERT INTO grammar_patterns (id, position, title, formula, level, explanation, signature)
       VALUES (@id, @position, @title, @formula, @level, @explanation, @signature)
       ON CONFLICT(id) DO UPDATE SET
         position = excluded.position, title = excluded.title, formula = excluded.formula,
         level = excluded.level, explanation = excluded.explanation, signature = excluded.signature`,
    );
    const deleteExamples = db.prepare('DELETE FROM grammar_examples WHERE pattern_id = ?');
    const insertExample = db.prepare(
      `INSERT INTO grammar_examples
         (id, pattern_id, idx, ja, idn, tokens, accept_orders, ja_answers, id_answers)
       VALUES (@id, @patternId, @idx, @ja, @idn, @tokens, @acceptOrders, @jaAnswers, @idAnswers)`,
    );

    patterns.forEach((p, position) => {
      upsertPattern.run({
        id: p.id,
        position,
        title: p.title,
        formula: p.formula,
        level: p.level,
        explanation: p.explanation,
        signature: p.signature,
      });
      deleteExamples.run(p.id);
      p.examples.forEach((e, idx) => {
        insertExample.run({
          id: e.id,
          patternId: p.id,
          idx,
          ja: e.ja,
          idn: e.idn,
          tokens: JSON.stringify(e.tokens),
          acceptOrders: e.acceptOrders ? JSON.stringify(e.acceptOrders) : null,
          jaAnswers: e.jaAnswers ? JSON.stringify(e.jaAnswers) : null,
          idAnswers: e.idAnswers ? JSON.stringify(e.idAnswers) : null,
        });
      });
    });

    const keep = patterns.map((p) => p.id);
    if (keep.length > 0) {
      db.prepare(`DELETE FROM grammar_patterns WHERE id NOT IN (${keep.map(() => '?').join(',')})`).run(...keep);
    } else {
      db.prepare('DELETE FROM grammar_patterns').run();
    }
    db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(SEED_HASH_KEY, hash);
  });
  tx();
  return true;
}

interface PatternRow {
  id: string;
  title: string;
  formula: string;
  level: string;
  explanation: string;
  signature: string;
}

interface ExampleRow {
  id: string;
  pattern_id: string;
  ja: string;
  idn: string;
  tokens: string;
  accept_orders: string | null;
  ja_answers: string | null;
  id_answers: string | null;
}

function rowToExample(row: ExampleRow): GrammarExample {
  return {
    id: row.id,
    patternId: row.pattern_id,
    ja: row.ja,
    idn: row.idn,
    tokens: JSON.parse(row.tokens),
    ...(row.accept_orders ? { acceptOrders: JSON.parse(row.accept_orders) } : {}),
    ...(row.ja_answers ? { jaAnswers: JSON.parse(row.ja_answers) } : {}),
    ...(row.id_answers ? { idAnswers: JSON.parse(row.id_answers) } : {}),
  };
}

/** Semua pola beserta contohnya, urut sesuai urutan seed. */
export function getGrammarPatterns(db: DB): GrammarPattern[] {
  const patterns = db
    .prepare('SELECT id, title, formula, level, explanation, signature FROM grammar_patterns ORDER BY position')
    .all() as PatternRow[];
  const examples = db.prepare('SELECT * FROM grammar_examples ORDER BY pattern_id, idx').all() as ExampleRow[];
  const byPattern = new Map<string, GrammarExample[]>();
  for (const row of examples) {
    const list = byPattern.get(row.pattern_id) ?? [];
    list.push(rowToExample(row));
    byPattern.set(row.pattern_id, list);
  }
  return patterns.map((p) => ({
    id: p.id,
    title: p.title,
    formula: p.formula,
    level: p.level as GrammarLevel,
    explanation: p.explanation,
    signature: p.signature,
    examples: byPattern.get(p.id) ?? [],
  }));
}

export function getGrammarPattern(db: DB, id: string): GrammarPattern | undefined {
  return getGrammarPatterns(db).find((p) => p.id === id);
}

// ---------------------------------------------------------------- statistik & kesalahan (P2.4.1)

export interface GrammarAttemptInput {
  patternId: string;
  exampleId: string;
  exercise: GrammarExerciseKind;
  verdict: Verdict;
  /** jenis kesalahan; dipakai hanya bila verdict != "correct" */
  mistakeKind?: GrammarMistakeKind;
  givenText: string;
  expectedText: string;
  at?: Date;
}

/**
 * Catat satu percobaan latihan grammar: naikkan `seen` (dan `correct` bila benar) untuk pola,
 * dan bila bukan "correct" tambahkan baris ke log kesalahan. Satu transaksi.
 */
export function recordGrammarAttempt(db: DB, attempt: GrammarAttemptInput): void {
  const at = (attempt.at ?? new Date()).toISOString();
  const ok = attempt.verdict === 'correct';
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO grammar_stats (pattern_id, seen, correct, last_seen_at)
       VALUES (@patternId, 1, @ok, @at)
       ON CONFLICT(pattern_id) DO UPDATE SET
         seen = seen + 1, correct = correct + @ok, last_seen_at = @at`,
    ).run({ patternId: attempt.patternId, ok: ok ? 1 : 0, at });

    db.prepare('INSERT INTO grammar_attempts (pattern_id, example_id, exercise, verdict, at) VALUES (?, ?, ?, ?, ?)').run(
      attempt.patternId,
      attempt.exampleId,
      attempt.exercise,
      attempt.verdict,
      at,
    );

    if (!ok) {
      const kind: GrammarMistakeKind = attempt.mistakeKind ?? (attempt.verdict === 'skipped' ? 'skipped' : 'pattern');
      db.prepare(
        `INSERT INTO grammar_mistakes (pattern_id, example_id, exercise, kind, given_text, expected_text, at)
         VALUES (@patternId, @exampleId, @exercise, @kind, @givenText, @expectedText, @at)`,
      ).run({
        patternId: attempt.patternId,
        exampleId: attempt.exampleId,
        exercise: attempt.exercise,
        kind,
        givenText: attempt.givenText,
        expectedText: attempt.expectedText,
        at,
      });
    }
  });
  tx();
}

interface StatRow {
  pattern_id: string;
  seen: number;
  correct: number;
  last_seen_at: string | null;
}

export function getPatternStats(db: DB): PatternStat[] {
  const rows = db.prepare('SELECT * FROM grammar_stats').all() as StatRow[];
  return rows.map((r) => ({
    patternId: r.pattern_id,
    seen: r.seen,
    correct: r.correct,
    lastSeenAt: r.last_seen_at,
  }));
}

/** Overwrite one pattern's stat row directly (used when importing an export, P4.1). */
export function setPatternStat(db: DB, stat: PatternStat): void {
  db.prepare(
    `INSERT INTO grammar_stats (pattern_id, seen, correct, last_seen_at)
     VALUES (@patternId, @seen, @correct, @lastSeenAt)
     ON CONFLICT(pattern_id) DO UPDATE SET
       seen = excluded.seen, correct = excluded.correct, last_seen_at = excluded.last_seen_at`,
  ).run({ patternId: stat.patternId, seen: stat.seen, correct: stat.correct, lastSeenAt: stat.lastSeenAt });
}

interface MistakeRow {
  id: number;
  pattern_id: string;
  example_id: string;
  exercise: string;
  kind: string;
  given_text: string;
  expected_text: string;
  at: string;
}

/** Log kesalahan terbaru lebih dulu; `patternId` memfilter satu pola. */
export function getGrammarMistakes(db: DB, opts: { patternId?: string; limit?: number } = {}): GrammarMistake[] {
  const limit = opts.limit ?? 200;
  const rows = (
    opts.patternId
      ? db.prepare('SELECT * FROM grammar_mistakes WHERE pattern_id = ? ORDER BY id DESC LIMIT ?').all(opts.patternId, limit)
      : db.prepare('SELECT * FROM grammar_mistakes ORDER BY id DESC LIMIT ?').all(limit)
  ) as MistakeRow[];
  return rows.map((r) => ({
    id: r.id,
    patternId: r.pattern_id,
    exampleId: r.example_id,
    exercise: r.exercise as GrammarExerciseKind,
    kind: r.kind as GrammarMistakeKind,
    givenText: r.given_text,
    expectedText: r.expected_text,
    at: r.at,
  }));
}

/**
 * Append mistake log rows from a previous export (P4.1). Rows already present (same pattern,
 * example, given text and timestamp) are skipped so re-importing the same export is harmless.
 */
export function importGrammarMistakes(db: DB, mistakes: readonly GrammarMistake[]): number {
  const exists = db.prepare(
    'SELECT 1 FROM grammar_mistakes WHERE pattern_id = ? AND example_id = ? AND given_text = ? AND at = ?',
  );
  const insert = db.prepare(
    `INSERT INTO grammar_mistakes (pattern_id, example_id, exercise, kind, given_text, expected_text, at)
     VALUES (@patternId, @exampleId, @exercise, @kind, @givenText, @expectedText, @at)`,
  );
  let inserted = 0;
  const tx = db.transaction(() => {
    for (const m of mistakes) {
      if (exists.get(m.patternId, m.exampleId, m.givenText, m.at)) continue;
      insert.run(m);
      inserted++;
    }
  });
  tx();
  return inserted;
}
