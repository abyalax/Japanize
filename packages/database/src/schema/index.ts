/**
 * Skema SQLite untuk versi CLI (better-sqlite3, sinkron — cocok untuk Ink app).
 * Versi web (IndexedDB) akan punya skema analog saat fase web digarap (saat ini "hold").
 */
import type Database from 'better-sqlite3';
import { GRAMMAR_STATEMENTS } from './grammar.js';

/**
 * Riwayat versi:
 *  1 — skema awal (P0).
 *  2 — cards.source (deck | user, untuk CRUD kata P1.1) dan quiz_sessions.lessons (P1.5).
 *  3 — word_stats.ease / interval_days / reps: state SM-2 untuk SRS (P3.5). Baris lama
 *      otomatis dapat nilai awal (ease 2.5, interval 0, reps 0) lewat DEFAULT kolom.
 *  4 — unit_progress: progres onboarding per unit (P6.2.1). Tabel baru, jadi database lama cukup
 *      menjalankan CREATE TABLE IF NOT EXISTS; flag onboarding disimpan di `settings` (`onboarding.<key>`).
 *  5 — dashboard (P7.5.2): grammar_attempts (log setiap percobaan grammar) dan index quiz_answers(answered_at).
 *      Percobaan sebelum v5 tidak bisa diisi ulang karena waktunya memang tidak pernah dicatat.
 *  6 — listening_progress: jumlah trek listening yang diputar sampai habis. Tabel baru.
 *  7 — cards.en dan cards.en_variants: arti bahasa Inggris. Baris lama mendapat nilai kosong.
 */
export const SCHEMA_VERSION = 8;

const STATEMENTS = `
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  number     INTEGER PRIMARY KEY,
  card_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cards (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  card_key     TEXT NOT NULL UNIQUE,  -- "{lesson}|{ja tanpa spasi}" — lihat shared/cardKey()
  lesson       INTEGER NOT NULL REFERENCES lessons(number) ON DELETE CASCADE,
  idx          INTEGER NOT NULL,
  ja           TEXT NOT NULL,
  idn          TEXT NOT NULL,
  ja_variants  TEXT NOT NULL,         -- JSON string[]
  id_variants  TEXT NOT NULL,         -- JSON string[]
  source       TEXT NOT NULL DEFAULT 'deck'  -- 'deck' = dari file markdown, 'user' = ditambah lewat /add
);
CREATE INDEX IF NOT EXISTS idx_cards_lesson ON cards(lesson);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Histori sesi quiz & jawaban (P1.5)
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  direction   TEXT NOT NULL,
  mode        TEXT NOT NULL,
  lessons     TEXT NOT NULL DEFAULT 'all',  -- format shared/formatLessons, mis. 1-3,5
  summary     TEXT              -- JSON QuizSessionSummary, diisi saat sesi selesai
);

CREATE TABLE IF NOT EXISTS quiz_answers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  card_key   TEXT NOT NULL,
  verdict    TEXT NOT NULL,
  given_text TEXT NOT NULL DEFAULT '',
  seconds    REAL NOT NULL DEFAULT 0,
  hints_used INTEGER NOT NULL DEFAULT 0,
  points     REAL NOT NULL DEFAULT 0,
  answered_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_session ON quiz_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_at ON quiz_answers(answered_at);

-- Statistik per kata (P1.5) & penjadwalan SRS (P3, kolom due_at)
CREATE TABLE IF NOT EXISTS word_stats (
  card_key     TEXT PRIMARY KEY,
  seen         INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT,
  due_at       TEXT
);

-- Progres listening: dicatat hanya saat trek selesai diputar
CREATE TABLE IF NOT EXISTS listening_progress (
  track_id       TEXT PRIMARY KEY,
  plays          INTEGER NOT NULL DEFAULT 0,
  last_played_at TEXT NOT NULL
);

-- Progres onboarding per unit (P6.2.1): satu baris per (track, nomor unit)
CREATE TABLE IF NOT EXISTS unit_progress (
  track         TEXT NOT NULL,
  number        INTEGER NOT NULL,
  status        TEXT NOT NULL,        -- passed | in-progress | available (skipped/unavailable diturunkan, tidak disimpan)
  attempts      INTEGER NOT NULL DEFAULT 0,
  best_accuracy REAL NOT NULL DEFAULT 0,
  last_at       TEXT,
  PRIMARY KEY (track, number)
);
`;

function hasColumn(db: Database.Database, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return rows.some((r) => r.name === column);
}

/** ALTER TABLE ... ADD COLUMN bila kolom belum ada (database lama dari skema versi 1). */
function ensureColumn(db: Database.Database, table: string, column: string, ddl: string): void {
  if (!hasColumn(db, table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

/** Nama arah quiz lama -> baru (skema versi 8). Hanya dijalankan sekali saat migrasi, tanpa alias saat membaca. */
const DIRECTION_RENAMES: readonly [from: string, to: string][] = [
  ['id-ja', 'meaning-ja'],
  ['ja-id', 'ja-meaning'],
];

function schemaVersion(db: Database.Database): number {
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get() as { value: string } | undefined;
  return row ? Number(row.value) : 0;
}

function renameDirectionValues(db: Database.Database): void {
  db.transaction(() => {
    for (const [from, to] of DIRECTION_RENAMES) {
      db.prepare("UPDATE settings SET value = ? WHERE key = 'direction' AND value = ?").run(to, from);
      db.prepare('UPDATE quiz_sessions SET direction = ? WHERE direction = ?').run(to, from);
    }
  })();
}

export function migrate(db: Database.Database): void {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(STATEMENTS); // membuat tabel yang belum ada (meta ikut), tidak mengubah baris
  const fromVersion = schemaVersion(db);
  ensureColumn(db, 'cards', 'source', "TEXT NOT NULL DEFAULT 'deck'");
  ensureColumn(db, 'quiz_sessions', 'lessons', "TEXT NOT NULL DEFAULT 'all'");
  ensureColumn(db, 'word_stats', 'ease', 'REAL NOT NULL DEFAULT 2.5');
  ensureColumn(db, 'word_stats', 'interval_days', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'word_stats', 'reps', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'cards', 'en', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'cards', 'en_variants', "TEXT NOT NULL DEFAULT '[]'");
  db.exec(GRAMMAR_STATEMENTS);
  if (fromVersion < 8) renameDirectionValues(db);
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)").run(String(SCHEMA_VERSION));
}
