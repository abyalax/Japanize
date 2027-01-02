/**
 * Export progress & stats data to CSV/JSON files (P4.1.1).
 * Convention (matches data/README.md): flat per-row data -> CSV, nested/structured data -> JSON.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type ExportManifest, exportProgressFromSource, type ProgressDataSource } from '@japanize/shared';
import type { DB } from '../client.js';
import { getAllGrammarAttempts } from '../repositories/dashboardRepository.js';
import { getGrammarMistakes, getPatternStats } from '../repositories/grammarRepository.js';
import { getListeningProgress } from '../repositories/listeningRepository.js';
import { getSettingValue, loadSettings, PROFILE_KEYS } from '../repositories/settingsRepository.js';
import { getAllSessionsWithAnswers, getAllWordStats } from '../repositories/statsRepository.js';
import { getAllOnboardingFlags, getAllUnitProgress } from '../repositories/unitProgressRepository.js';

class SQLiteProgressDataSource implements ProgressDataSource {
  constructor(private db: DB) {}

  getWordStats() {
    return getAllWordStats(this.db);
  }

  getGrammarStats() {
    return getPatternStats(this.db);
  }

  getQuizSessions() {
    return getAllSessionsWithAnswers(this.db);
  }

  getGrammarMistakes() {
    return getGrammarMistakes(this.db, { limit: Number.MAX_SAFE_INTEGER });
  }

  getGrammarAttempts() {
    return getAllGrammarAttempts(this.db);
  }

  getSettings() {
    // Merge profile settings with loadSettings
    const profile: Record<string, string> = {};
    for (const key of PROFILE_KEYS) {
      const value = getSettingValue(this.db, key);
      if (value) profile[key] = value;
    }
    return { ...loadSettings(this.db), ...profile };
  }

  getListeningProgress() {
    return getListeningProgress(this.db);
  }

  getUnitProgress() {
    return getAllUnitProgress(this.db);
  }

  getOnboardingFlags() {
    return getAllOnboardingFlags(this.db);
  }
}

/** Write every stored progress table into `targetDir`. Returns the manifest written alongside them. */
export async function exportProgress(db: DB, targetDir: string): Promise<ExportManifest> {
  mkdirSync(targetDir, { recursive: true });

  const source = new SQLiteProgressDataSource(db);
  const { manifest, files } = await exportProgressFromSource(source);

  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(targetDir, name), content);
  }

  return manifest;
}
