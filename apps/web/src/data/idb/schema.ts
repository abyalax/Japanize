/**
 * Padanan IndexedDB dari packages/database/src/schema. Nama store sama dengan nama tabel;
 * field memakai camelCase tipe di @japanize/shared.
 */

import type { PolaEntry } from '@japanize/sentences';
import type {
  Card,
  CardSource,
  Direction,
  GrammarAttempt,
  GrammarExample,
  GrammarMistake,
  GrammarPattern,
  PatternStat,
  QuizAnswer,
  StoredQuizSession,
  WordStat,
} from '@japanize/shared';
import { type DBSchema, type IDBPDatabase, type IDBPTransaction, openDB, type StoreNames } from 'idb';
import type { UnitStatus } from '../types';

/** Harus sama dengan SCHEMA_VERSION di packages/database (dijaga test). */
export const DB_VERSION = 8;
export const DB_NAME = 'japanize';

export interface CardRow extends Card {
  id?: number;
  cardKey: string;
  source: CardSource;
}

export interface UnitRow {
  track: string;
  number: number;
  status: UnitStatus;
  attempts: number;
  bestAccuracy: number;
  lastAt?: string;
}

type KeyValue = { key: string; value: string };

export interface JapanizeSchema extends DBSchema {
  meta: { key: string; value: KeyValue };
  lessons: { key: number; value: { number: number; cardCount: number } };
  cards: { key: number; value: CardRow; indexes: { cardKey: string; lesson: number } };
  settings: { key: string; value: KeyValue };
  quiz_sessions: { key: number; value: Omit<StoredQuizSession, 'id'> & { id?: number } };
  quiz_answers: {
    key: number;
    value: QuizAnswer & { id?: number; sessionId: number };
    indexes: { sessionId: number; answeredAt: string };
  };
  word_stats: { key: string; value: WordStat };
  unit_progress: { key: [string, number]; value: UnitRow };
  grammar_patterns: { key: string; value: Omit<GrammarPattern, 'examples'> & { position: number } };
  grammar_examples: { key: string; value: GrammarExample & { idx: number }; indexes: { patternId: string } };
  grammar_stats: { key: string; value: PatternStat };
  grammar_mistakes: { key: number; value: GrammarMistake; indexes: { patternId: string } };
  grammar_attempts: { key: number; value: GrammarAttempt; indexes: { at: string } };
  listening_progress: { key: string; value: { trackId: string; plays: number; lastPlayedAt: string } };
  sentence_patterns: { key: number; value: { position: number; pattern: PolaEntry } };
}

export type Database = IDBPDatabase<JapanizeSchema>;
export type Stores = StoreNames<JapanizeSchema>[];
export type WriteTransaction = IDBPTransaction<JapanizeSchema, Stores, 'readwrite'>;

function createStores(db: Database): void {
  db.createObjectStore('meta', { keyPath: 'key' });
  db.createObjectStore('lessons', { keyPath: 'number' });
  const cards = db.createObjectStore('cards', { keyPath: 'id', autoIncrement: true });
  cards.createIndex('cardKey', 'cardKey', { unique: true });
  cards.createIndex('lesson', 'lesson');
  db.createObjectStore('settings', { keyPath: 'key' });
  db.createObjectStore('quiz_sessions', { keyPath: 'id', autoIncrement: true });
  const answers = db.createObjectStore('quiz_answers', { keyPath: 'id', autoIncrement: true });
  answers.createIndex('sessionId', 'sessionId');
  answers.createIndex('answeredAt', 'answeredAt');
  db.createObjectStore('word_stats', { keyPath: 'cardKey' });
  db.createObjectStore('unit_progress', { keyPath: ['track', 'number'] });
  db.createObjectStore('grammar_patterns', { keyPath: 'id' });
  db.createObjectStore('grammar_examples', { keyPath: 'id' }).createIndex('patternId', 'patternId');
  db.createObjectStore('grammar_stats', { keyPath: 'patternId' });
  db.createObjectStore('grammar_mistakes', { keyPath: 'id', autoIncrement: true }).createIndex('patternId', 'patternId');
  db.createObjectStore('sentence_patterns', { keyPath: 'position' });
}

const DIRECTION_RENAMES: Readonly<Record<string, Direction>> = {
  'id-ja': 'meaning-ja',
  'ja-id': 'ja-meaning',
};

/** Ganti arah lama di `settings` (key `direction`) dan di setiap sesi quiz, dalam transaksi upgrade. */
async function renameQuizDirections(tx: IDBPTransaction<JapanizeSchema, StoreNames<JapanizeSchema>[], 'versionchange'>) {
  const settings = tx.objectStore('settings');
  const stored = await settings.get('direction');
  if (stored && typeof stored.value === 'string' && stored.value in DIRECTION_RENAMES) {
    await settings.put({ key: 'direction', value: DIRECTION_RENAMES[stored.value] });
  }
  const sessions = tx.objectStore('quiz_sessions');
  for (const session of await sessions.getAll()) {
    const renamed = DIRECTION_RENAMES[session.direction];
    if (renamed) await sessions.put({ ...session, direction: renamed });
  }
}

export function openDatabase(name = DB_NAME): Promise<Database> {
  return openDB<JapanizeSchema>(name, DB_VERSION, {
    upgrade(db, oldVersion, _newVersion, transaction) {
      // web belum pernah merilis versi 1–3, jadi database baru langsung memakai skema terakhir.
      if (oldVersion < 1) createStores(db);
      if (oldVersion < 5) {
        const attempts = db.createObjectStore('grammar_attempts', { keyPath: 'id', autoIncrement: true });
        attempts.createIndex('at', 'at');
      }
      if (oldVersion < 6) db.createObjectStore('listening_progress', { keyPath: 'trackId' });
      // v7: kartu punya `en` / `enVariants` (arti_en). Tidak ada store baru; seed ulang lewat hash CSV
      // mengisi field itu pada kartu deck yang sudah ada.
      if (oldVersion < 7) {
        // sengaja kosong
      }
      // v8: nama arah quiz berubah (id-ja -> meaning-ja, ja-id -> ja-meaning). Nilai tersimpan diganti
      // sekali di sini; tidak ada pembacaan alias saat runtime. Sama dengan migrasi di packages/database.
      if (oldVersion < 8) void renameQuizDirections(transaction);
    },
    // tab lain ingin upgrade: lepaskan koneksi agar tidak menggantung
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
    },
  });
}

/** Satu transaksi tulis; batal seluruhnya bila `work` gagal. Di dalamnya hanya boleh await operasi IDB. */
export async function write<T>(db: Database, stores: Stores, work: (tx: WriteTransaction) => Promise<T>): Promise<T> {
  const tx = db.transaction(stores, 'readwrite');
  const done = tx.done;
  done.catch(() => {});
  try {
    const result = await work(tx);
    await done;
    return result;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // transaksi sudah selesai atau sudah dibatalkan
    }
    throw error;
  }
}
