import type { GrammarAttempt, GrammarMistake, GrammarPattern } from '@japanize/shared';
import type { GrammarAttemptInput, GrammarRepository } from '../types';
import { type Database, type WriteTransaction, write } from './schema';

/** Ganti seluruh pola; statistik dan log kesalahan tidak disentuh. */
export async function replaceGrammar(tx: WriteTransaction, patterns: readonly GrammarPattern[]): Promise<void> {
  await tx.objectStore('grammar_patterns').clear();
  await tx.objectStore('grammar_examples').clear();
  for (const [position, { examples, ...pattern }] of patterns.entries()) {
    await tx.objectStore('grammar_patterns').put({ ...pattern, position });
    for (const [idx, example] of examples.entries()) await tx.objectStore('grammar_examples').put({ ...example, idx });
  }
}

async function record(tx: WriteTransaction, attempt: GrammarAttemptInput): Promise<void> {
  const { patternId, exampleId, exercise, verdict, givenText, expectedText } = attempt;
  const at = (attempt.at ?? new Date()).toISOString();
  const ok = verdict === 'correct';

  const stats = tx.objectStore('grammar_stats');
  const stat = (await stats.get(patternId)) ?? { patternId, seen: 0, correct: 0, lastSeenAt: null };
  await stats.put({ patternId, seen: stat.seen + 1, correct: stat.correct + (ok ? 1 : 0), lastSeenAt: at });

  // Log setiap percobaan untuk dashboard
  const grammarAttempt: GrammarAttempt = { patternId, exampleId, exercise, verdict, at };
  await tx.objectStore('grammar_attempts').add(grammarAttempt);

  if (ok) return;

  const kind = attempt.mistakeKind ?? (verdict === 'skipped' ? 'skipped' : 'pattern');
  await tx.objectStore('grammar_mistakes').add({ patternId, exampleId, exercise, kind, givenText, expectedText, at });
}

const sameMistake = (a: GrammarMistake, b: GrammarMistake) =>
  a.patternId === b.patternId && a.exampleId === b.exampleId && a.givenText === b.givenText && a.at === b.at;

export function createGrammarRepository(db: Database): GrammarRepository {
  const getPatterns = async (): Promise<GrammarPattern[]> => {
    const [patterns, examples] = await Promise.all([db.getAll('grammar_patterns'), db.getAll('grammar_examples')]);
    examples.sort((a, b) => a.idx - b.idx);
    return patterns
      .sort((a, b) => a.position - b.position)
      .map(({ position: _position, ...pattern }) => ({
        ...pattern,
        examples: examples.filter((e) => e.patternId === pattern.id).map(({ idx: _idx, ...example }) => example),
      }));
  };

  return {
    async seed(patterns) {
      if (JSON.stringify(await getPatterns()) === JSON.stringify(patterns)) return false;
      await write(db, ['grammar_patterns', 'grammar_examples'], (tx) => replaceGrammar(tx, patterns));
      return true;
    },
    getPatterns,
    getPattern: async (id) => (await getPatterns()).find((p) => p.id === id),
    recordAttempt: (attempt) => write(db, ['grammar_stats', 'grammar_attempts', 'grammar_mistakes'], (tx) => record(tx, attempt)),
    getAttemptsSince: (sinceIso) => db.getAllFromIndex('grammar_attempts', 'at', IDBKeyRange.lowerBound(sinceIso)),
    getPatternStats: () => db.getAll('grammar_stats'),
    setPatternStat: async (stat) => {
      await db.put('grammar_stats', stat);
    },

    async getMistakes({ patternId, limit = 200 } = {}) {
      const rows = patternId
        ? await db.getAllFromIndex('grammar_mistakes', 'patternId', patternId)
        : await db.getAll('grammar_mistakes');
      return rows.reverse().slice(0, limit);
    },

    importMistakes: (mistakes) =>
      write(db, ['grammar_mistakes'], async (tx) => {
        const store = tx.objectStore('grammar_mistakes');
        const known = await store.getAll();
        let inserted = 0;
        for (const { id: _id, ...mistake } of mistakes) {
          if (known.some((row) => sameMistake(row, mistake))) continue;
          await store.add(mistake);
          known.push(mistake);
          inserted++;
        }
        return inserted;
      }),
  };
}
