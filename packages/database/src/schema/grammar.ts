/**
 * Tabel Grammar Engine (P2). Dipisah dari schema/index.ts supaya perubahan Learning Engine (P1)
 * dan Grammar Engine tidak saling bertabrakan. Semua statement idempotent (IF NOT EXISTS).
 */
export const GRAMMAR_STATEMENTS = `
CREATE TABLE IF NOT EXISTS grammar_patterns (
  id          TEXT PRIMARY KEY,        -- slug stabil, mis. "n-wa-n-desu"
  position    INTEGER NOT NULL DEFAULT 0,
  title       TEXT NOT NULL,
  formula     TEXT NOT NULL,
  level       TEXT NOT NULL,
  explanation TEXT NOT NULL,
  signature   TEXT NOT NULL            -- regex heuristik pencocok pola
);

CREATE TABLE IF NOT EXISTS grammar_examples (
  id            TEXT PRIMARY KEY,      -- "{pattern_id}#{n}"
  pattern_id    TEXT NOT NULL REFERENCES grammar_patterns(id) ON DELETE CASCADE,
  idx           INTEGER NOT NULL,
  ja            TEXT NOT NULL,
  idn           TEXT NOT NULL,
  tokens        TEXT NOT NULL,         -- JSON string[]
  accept_orders TEXT,                  -- JSON string[][] | NULL
  ja_answers    TEXT,                  -- JSON string[] | NULL
  id_answers    TEXT                   -- JSON string[] | NULL
);
CREATE INDEX IF NOT EXISTS idx_grammar_examples_pattern ON grammar_examples(pattern_id);

-- statistik per pola (padanan word_stats)
CREATE TABLE IF NOT EXISTS grammar_stats (
  pattern_id   TEXT PRIMARY KEY,
  seen         INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT
);

-- log kesalahan; sengaja tanpa FOREIGN KEY agar riwayat bertahan saat seed pola di-sinkron ulang
CREATE TABLE IF NOT EXISTS grammar_mistakes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  pattern_id    TEXT NOT NULL,
  example_id    TEXT NOT NULL,
  exercise      TEXT NOT NULL,         -- builder | translate-id-ja | translate-ja-id
  kind          TEXT NOT NULL,         -- order | pattern | vocabulary | typo | skipped
  given_text    TEXT NOT NULL DEFAULT '',
  expected_text TEXT NOT NULL DEFAULT '',
  at            TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_grammar_mistakes_pattern ON grammar_mistakes(pattern_id);

-- log setiap percobaan (benar maupun salah), sumber aktivitas harian dashboard
CREATE TABLE IF NOT EXISTS grammar_attempts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  pattern_id TEXT NOT NULL,
  example_id TEXT NOT NULL,
  exercise   TEXT NOT NULL,
  verdict    TEXT NOT NULL,
  at         TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_grammar_attempts_at ON grammar_attempts(at);
`;
