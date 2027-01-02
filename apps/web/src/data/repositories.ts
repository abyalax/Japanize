import { loadKosakataFromCsv } from '@japanize/sentences';
import { createGrammarRepository } from './idb/grammar';
import { createListeningRepository } from './idb/listening';
import { DB_NAME, openDatabase } from './idb/schema';
import { builtInDeck, type SeedSources, seedDatabase } from './idb/seed';
import { createSettingsRepository } from './idb/settings';
import { createStatsRepository } from './idb/stats';
import { createUnitProgressRepository } from './idb/unitProgress';
import { createVocabularyRepository } from './idb/vocabulary';
import type { KanjiEntry, Repositories } from './types';

export type LoadRepositories = () => Promise<Repositories>;

export async function openRepositories(sources: SeedSources, name = DB_NAME): Promise<Repositories> {
  const db = await openDatabase(name);
  await seedDatabase(db, sources);
  return {
    vocabulary: createVocabularyRepository(db, () => builtInDeck(sources.vocabulary)),
    settings: createSettingsRepository(db),
    stats: createStatsRepository(db),
    grammar: createGrammarRepository(db),
    unitProgress: createUnitProgressRepository(db),
    listening: createListeningRepository(db),
    sentences: {
      getPatterns: async () => (await db.getAll('sentence_patterns')).map((row) => row.pattern),
      getVocabulary: async () => loadKosakataFromCsv(sources.vocabulary),
    },
    kanji: { all: async () => JSON.parse(sources.kanji) as KanjiEntry[] },
  };
}

/** Database dibuka sekali saat pertama dipakai; kegagalan tidak di-cache supaya bisa dicoba lagi. */
export function createRepositoryLoader(open: LoadRepositories): LoadRepositories {
  let pending: Promise<Repositories> | undefined;
  return () => {
    pending ??= open().catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}
