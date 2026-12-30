/**
 * Export progress & stats data to CSV/JSON files (P4.1.1).
 * Convention (matches data/README.md): flat per-row data -> CSV, nested/structured data -> JSON.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type ExportManifest, progressExport } from '@japanize/shared';
import type { DB } from '../client.js';
import { getGrammarMistakes, getPatternStats } from '../repositories/grammarRepository.js';
import { loadSettings } from '../repositories/settingsRepository.js';
import { getAllSessionsWithAnswers, getAllWordStats } from '../repositories/statsRepository.js';
import { getAllOnboardingFlags, getAllUnitProgress } from '../repositories/unitProgressRepository.js';

export type { ExportManifest };

/** Write every stored progress table into `targetDir`. Returns the manifest written alongside them. */
export function exportProgress(db: DB, targetDir: string): ExportManifest {
  mkdirSync(targetDir, { recursive: true });
  const { manifest, files } = progressExport({
    wordStats: getAllWordStats(db),
    grammarStats: getPatternStats(db),
    quizSessions: getAllSessionsWithAnswers(db),
    grammarMistakes: getGrammarMistakes(db, { limit: Number.MAX_SAFE_INTEGER }),
    settings: loadSettings(db),
    unitProgress: getAllUnitProgress(db),
    onboardingFlags: getAllOnboardingFlags(db),
  });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(targetDir, name), content);
  return manifest;
}
