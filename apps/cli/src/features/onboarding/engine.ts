import { createSqliteProgressStore, type DB } from '@japanize/database';
import { createOnboarding, type OnboardingEngine, type OnboardingPolicy } from '@japanize/onboarding';
import { ContentSource } from './content.js';
import { createProviders } from './providers.js';

export interface LearnInit {
  db: DB;
  /** folder data aktif, dibaca lazily supaya perubahan lewat /data ikut terlihat */
  dataDir: () => string | null;
  appRoot: string;
  /** jam yang disuntikkan (runner statis: --now) */
  now?: () => Date;
  policy?: Partial<OnboardingPolicy>;
}

export interface Learn {
  engine: OnboardingEngine;
  source: ContentSource;
}

/** Rangkai engine onboarding: provider konten (adapter) + ProgressStore SQLite (tabel unit_progress dan settings). */
export function createLearn(init: LearnInit): Learn {
  const source = new ContentSource({ db: init.db, dataDir: init.dataDir, appRoot: init.appRoot });
  const engine = createOnboarding({
    providers: createProviders(source),
    store: createSqliteProgressStore(init.db),
    policy: init.policy,
    now: init.now,
  });
  return { engine, source };
}
