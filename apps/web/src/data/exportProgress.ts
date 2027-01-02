/** Export progres dari IndexedDB sebagai ZIP. Isinya sama dengan export CLI, sehingga bisa digabung lewat CLI. */
import { exportProgressFromSource, type ProgressDataSource, toCsv } from '@japanize/shared';
import { strToU8, zipSync } from 'fflate';
import type { Repositories } from './types';

class IndexedDBProgressDataSource implements ProgressDataSource {
  constructor(private repositories: Repositories) {}

  async getWordStats() {
    return await this.repositories.stats.getAllWordStats();
  }

  async getGrammarStats() {
    return await this.repositories.grammar.getPatternStats();
  }

  async getQuizSessions() {
    return await this.repositories.stats.getAllSessionsWithAnswers();
  }

  async getGrammarMistakes() {
    return await this.repositories.grammar.getMistakes({ limit: Number.MAX_SAFE_INTEGER });
  }

  async getGrammarAttempts() {
    // IndexedDB repository doesn't have a getAllAttempts method yet
    // For now, return empty array - this can be added later if needed
    return [];
  }

  async getSettings() {
    return await this.repositories.settings.load();
  }

  async getListeningProgress() {
    return await this.repositories.listening.progress();
  }

  async getUnitProgress() {
    return await this.repositories.unitProgress.all();
  }

  async getOnboardingFlags() {
    return await this.repositories.unitProgress.flags();
  }

  async getExtraFiles() {
    const cards = await this.repositories.vocabulary.getCardRecords();
    return {
      'my-words.csv': toCsv(
        ['id', 'word', 'category', 'subcategory', 'arti', 'lesson', 'notes', 'arti_en'],
        cards
          .filter(({ source }) => source === 'user')
          .map(({ card }) => ({
            id: `user-${card.lesson}-${card.index}`,
            word: card.ja,
            arti: card.idn,
            lesson: card.lesson,
            arti_en: card.en ?? '',
          })),
      ),
    };
  }
}

/** Isi tiap file, sebelum dikompres. */
export async function progressFiles(repositories: Repositories, now = new Date()): Promise<Record<string, string>> {
  const source = new IndexedDBProgressDataSource(repositories);
  const { files } = await exportProgressFromSource(source, now);
  return files;
}

export async function exportProgressZip(repositories: Repositories, now = new Date()): Promise<Uint8Array<ArrayBuffer>> {
  const files = await progressFiles(repositories, now);
  const entries = Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)]));
  return new Uint8Array(zipSync(entries, { mtime: now }));
}
