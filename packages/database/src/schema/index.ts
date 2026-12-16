/**
 * Skema SQLite untuk versi CLI (better-sqlite3, sinkron — cocok untuk Ink app).
 * Versi web (IndexedDB) akan punya skema analog saat fase web digarap (saat ini "hold").
 */
import type Database from "better-sqlite3";

export const SCHEMA_VERSION = 1;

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
  id_variants  TEXT NOT NULL          -- JSON string[]
);
CREATE INDEX IF NOT EXISTS idx_cards_lesson ON cards(lesson);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Phase 2+: histori sesi quiz & jawaban (bentuk disiapkan sekarang)
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  direction   TEXT NOT NULL,
  mode        TEXT NOT NULL,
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

-- Phase 2/4: statistik & penjadwalan SRS per kata
CREATE TABLE IF NOT EXISTS word_stats (
  card_key     TEXT PRIMARY KEY,
  seen         INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT,
  due_at       TEXT
);
`;

export function migrate(db: Database.Database): void {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(STATEMENTS);
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)").run(
    String(SCHEMA_VERSION),
  );
}
