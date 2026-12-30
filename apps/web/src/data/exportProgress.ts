/** Export progres dari IndexedDB sebagai ZIP. Isinya sama dengan export CLI, sehingga bisa digabung lewat CLI. */
import { progressExport, toCsv } from '@japanize/shared';
import { strToU8, zipSync } from 'fflate';
import type { Repositories } from './types';

/** Isi tiap file, sebelum dikompres. */
export async function progressFiles(repositories: Repositories, now = new Date()): Promise<Record<string, string>> {
  const { stats, grammar, settings, unitProgress, vocabulary } = repositories;
  const [wordStats, grammarStats, quizSessions, grammarMistakes, stored, units, onboardingFlags, cards] = await Promise.all([
    stats.getAllWordStats(),
    grammar.getPatternStats(),
    stats.getAllSessionsWithAnswers(),
    grammar.getMistakes({ limit: Number.MAX_SAFE_INTEGER }),
    settings.load(),
    unitProgress.all(),
    unitProgress.flags(),
    vocabulary.getCardRecords(),
  ]);

  const { files } = progressExport(
    {
      wordStats,
      grammarStats,
      quizSessions,
      grammarMistakes,
      settings: stored,
      unitProgress: units,
      onboardingFlags,
    },
    now,
  );
  // hanya ada di web: cadangan kata buatan pengguna, dalam format kosakata.csv
  files['my-words.csv'] = toCsv(
    ['id', 'word', 'category', 'subcategory', 'arti', 'lesson', 'notes'],
    cards
      .filter(({ source }) => source === 'user')
      .map(({ card }) => ({ id: `user-${card.lesson}-${card.index}`, word: card.ja, arti: card.idn, lesson: card.lesson })),
  );
  return files;
}

export async function exportProgressZip(repositories: Repositories, now = new Date()): Promise<Uint8Array<ArrayBuffer>> {
  const files = await progressFiles(repositories, now);
  const entries = Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)]));
  return new Uint8Array(zipSync(entries, { mtime: now }));
}
