## P0. Core CLI
- [x] P0.1 Ink application shell
    - [x] P0.1.1 Entry point (`apps/cli/src/index.tsx`)
    - [x] P0.1.2 State machine utama (`App.tsx`: screen state, keyboard handling)
- [x] P0.2 Command palette ("/" atau ":")
    - [x] P0.2.1 Command registry generik (`@kotoba/shared` CommandRegistry)
    - [x] P0.2.2 Wiring command CLI (`apps/cli/src/lib/commands.ts`)
- [x] P0.3 Keyboard navigation (`useInput` di `App.tsx`: "/", ":", "?", Esc)
- [x] P0.4 Dashboard
    - [x] P0.4.1 Layar Dashboard (status deck, masalah pairing, log perintah)
    - [x] P0.4.2 Layar Help (daftar command)
- [x] P0.5 SQLite persistence (`packages/database`)
    - [x] P0.5.1 Schema (lessons, cards, settings, quiz_sessions, quiz_answers, word_stats)
    - [x] P0.5.2 Client (`openDatabase` + migrasi)
    - [x] P0.5.3 Repositories (vocabulary, settings, stats)
- [x] P0.6 Parser data kosakata (port dari `loader.py` + `text.py`)
    - [x] P0.6.1 `text.ts` (squash, variants, editDistance, mask)
    - [x] P0.6.2 `loader.ts` (parseSections, findFiles, loadDeck)

## P1. Learning Engine
- [x] P1.1 Vocabulary database
    - [x] P1.1.1 Skema (`packages/database/src/schema`, v2: `cards.source`, `quiz_sessions.lessons`, migrasi otomatis dari v1)
    - [x] P1.1.2 CRUD kata: `/words`, `/add`, `/edit`, `/rm` (kata dari file read-only; kata buatan sendiri bertahan saat deck di-import ulang)
- [x] P1.2 Kana recognition (port `kosakata/core/kana.py` -> `packages/core/src/kana`)
    - [x] P1.2.1 `canonJa` (normalisasi hiragana/katakana)
    - [x] P1.2.2 `romajiToKana` (konversi romaji -> kana)
- [x] P1.3 Interactive quiz (port `kosakata/core/quiz.py` -> `packages/core`, lalu `useQuiz`)
    - [x] P1.3.1 Build questions (grouping arah id-ja/ja-id, gabung soal sama)
    - [x] P1.3.2 Judge jawaban (ketik + toleransi typo, pilihan ganda)
    - [x] P1.3.3 QuizRun session (skor, streak, hint)
- [x] P1.4 Answer feedback (layar Quiz di `apps/cli/src/screens`)
    - [x] P1.4.1 Tampilan verdict per soal (correct/close/wrong + interpretasi romaji)
    - [x] P1.4.2 Layar ringkasan akhir (skor, akurasi, daftar kata salah)
- [x] P1.5 Progress tracking (`useProgress`, `statsRepository.recordQuizSession`)
    - [x] P1.5.1 Catat statistik per kata (seen/correct)
    - [x] P1.5.2 Daftar kata lemah (weak_cards)

## P2. Grammar Engine
- [x] P2.1 Grammar pattern database (`packages/grammar`)
    - [x] P2.1.1 Skema pola tata bahasa (`@japanize/shared` types/grammar.ts, tabel `grammar_*` di `packages/database`)
    - [x] P2.1.2 Seed data pola awal (`data/grammar.json`, 15 pola N5, dimuat `loadGrammarFromJson`, disinkron ke SQLite lewat `seedGrammar`)
- [x] P2.2 Sentence builder
    - [x] P2.2.1 UI susun potongan kata (`/build [id-pola] [jumlah]`, `screens/GrammarBuilder.tsx`, hook `useSentenceBuilder`)
    - [x] P2.2.2 Validasi urutan/pola benar (`grammar/builder.ts`: `judgeArrangement` — urutan kunci + `acceptOrders`, close bila tertukar/pola terpenuhi)
- [x] P2.3 Translation exercise
    - [x] P2.3.1 Arah Indonesia -> Jepang (`/translate id-ja`)
    - [x] P2.3.2 Arah Jepang -> Indonesia (`/translate ja-id`)
- [x] P2.4 Mistake tracking
    - [x] P2.4.1 Catat kesalahan per pola (tabel `grammar_stats` + `grammar_mistakes`, `recordGrammarAttempt`, layar `/gstats`)
    - [x] P2.4.2 Integrasi ke `packages/core/analytics` (`analytics/grammar.ts`: `weakestPatternsFirst`, `summarizeMistakes`)

## P3. Immersive Experience
- [x] P3.1 Audio pronunciation (OS audio player di CLI)
    - [x] P3.1.1 Sumber audio (TTS / file rekaman) See on [audio](docs/audio/README.md)
    - [x] P3.1.2 Pemutaran via OS audio player
- [x] P3.2 Sound effects
    - [x] P3.2.1 Efek jawaban benar/salah
    - [x] P3.2.2 Efek navigasi/transisi layar
- [x] P3.3 Animated progress (Ink)
    - [x] P3.3.1 Progress bar soal berjalan
    - [x] P3.3.2 Animasi streak/skor
- [x] P3.4 Advanced dashboard
    - [x] P3.4.1 Grafik progress per pelajaran
    - [x] P3.4.2 Ringkasan mingguan/statistik lanjutan
- [x] P3.5 SRS scheduling (`packages/core/src/srs`, kolom `word_stats.due_at` sudah ada di skema)
    - [x] P3.5.1 Algoritma due date (mis. varian SM-2 sederhana)
    - [x] P3.5.2 Integrasi ke pemilihan soal (mode --weak/--due)

## P4. Extensibility
- [x] P4.1 Import/export (`packages/database/src/backup/{exportData,importData}.ts`, perintah `/export`, `/import`, `/import-progress`)
    - [x] P4.1.1 Export data (progress, stats) — CSV untuk data flat (`word-stats.csv`, `grammar-stats.csv`), JSON untuk data bersarang (`quiz-sessions.json`, `grammar-mistakes.json`, `settings.json`) + `manifest.json`
    - [x] P4.1.2 Import deck/data kosakata custom — `/import <folder>` (pakai `loadDeck` + `importDeck` yang sudah ada)
- [ ] P4.2 Custom quiz packs
    - [ ] P4.2.1 Format quiz pack
    - [ ] P4.2.2 Loader pack dari luar `data/` bawaan
- [ ] P4.3 Plugin architecture
    - [ ] P4.3.1 API/interface plugin
    - [ ] P4.3.2 Contoh plugin referensi
- [x] P4.4 Backup and restore (`packages/database/src/backup/dbFile.ts`)
    - [x] P4.4.1 Backup database (`japanize.db`) — perintah `/backup [folder]`, checkpoint WAL lalu salin file
    - [x] P4.4.2 Restore dari backup — flag startup `japanize --restore <file-backup>` (koneksi better-sqlite3 cuma satu per proses, jadi tidak lewat command di tengah sesi)

## P5. Onboarding [See Docs](./docs/onboarding/onboarding-plan.md)
- [ ] P6.1 Kontrak dan paket
    - [x] P6.1.1 Skeleton packages/onboarding (model, ports, tsconfig; test runner menyusul bersama tes)
    - [x] P6.1.2 buildJourney + strategi interleaved / by-track + level JLPT (startLevel, skipped)
    - [x] P6.1.3 Policy: completion, gating, recommend
    - [x] P6.1.4 Flow state machine + view-model
- [x] P6.2 Persistensi
    - [x] P6.2.1 Schema v4: unit_progress + migrasi
    - [x] P6.2.2 Adapter SQLite untuk ProgressStore
    - [x] P6.2.3 Export / import-progress unit-progress.csv
- [x] P6.3 Adapter konten (apps/cli)
    - [x] P6.3.1 lessonProvider, grammarProvider (+ penomoran), sentencesProvider
    - [x] P6.3.2 Pemetaan hasil sesi → UnitResult
    - [x] P6.3.3 Flag filter lesson (-l) untuk /kalimat
- [x] P6.4 UI CLI
    - [x] P6.4.1 Layar Welcome (pilih level JLPT), Roadmap, Briefing, Result
    - [x] P6.4.2 Kartu "Langkah berikutnya" di Dashboard
    - [x] P6.4.3 Command /learn, /path, /welcome, /level
- [ ] P6.5 Mode statis + tes
    - [x] P6.5.1 japanize run learn / path / welcome / level (--json); `learn --auto|--answer` menjalankan sesi dan mencatat hasil
    - [ ] P6.5.2 Tes e2e alur pengguna baru (--fresh --seed --now)

## P6. Dashboard [See Docs](./docs/dashboard/dashboard-plan.md)
- [x] P6.1 Kontrak dan paket
    - [x] P6.1.1 Skeleton packages/dashboard (model, ports, tsconfig, test runner, registry ReportProvider)
- [x] P6.2 Agregat
    - [x] P6.2.1 Streak hari, heatmap bucket (daily/weekly/monthly), fast recall, forecast due
    - [x] P6.2.2 Format angka, durasi, tanggal + tes murni (now diinjeksi)
- [x] P6.3 Report
    - [x] P6.3.1 Overview, Vocabulary, Grammar, Review, History sebagai provider + view-model
    - [x] P6.3.2 Report unavailable (Kanji) dan widget "-" dengan alasan
- [x] P6.4 Flow
    - [x] P6.4.1 State machine tab, granularity, seleksi, refresh, activate()
- [x] P6.5 Adapter dan persistensi (apps/cli)
    - [x] P6.5.1 Adapter port dari core, database, shared
    - [x] P6.5.2 Schema v5: tabel grammar_attempts + index (grammar_attempts.at, quiz_answers.answered_at), isi dari recordGrammarAttempt
    - [x] P6.5.3 Export / import grammar-attempts.csv + key settings profile.name / profile.handle
- [x] P6.6 UI CLI
    - [x] P6.6.1 Layar Stats bertab (80 kolom) dan layout ringkas (60 kolom)
    - [x] P6.6.2 Strip ringkasan di Home + routing /stats [report]
- [x] P6.7 Mode statis + tes
    - [x] P6.7.1 japanize run stats [report] [--period] [--json]

## Hybrid Input Architecture Testing [See Docs](./docs/hybrid-input-architecture.md)

### Manual Testing Checklist

1. **Microsoft Japanese IME Composition**
   - [ ] Type phonetic input (romaji or kana)
   - [ ] Verify composition text is displayed
   - [ ] Verify candidate selection windows appear
   - [ ] Test canceling composition (Escape)
   - [ ] Test backspace during composition
   - [ ] Test Enter to commit

2. **Unicode Support**
   - [ ] Type hiragana (e.g., こんにちは)
   - [ ] Type katakana (e.g., コンニチハ)
   - [ ] Type kanji (e.g., 日本語)
   - [ ] Type emoji (e.g., 👋 🇯🇵)
   - [ ] Paste multi-character text

3. **Terminal Compatibility**
   - [ ] Windows Terminal
   - [ ] VS Code integrated terminal
   - [ ] Command Prompt
   - [ ] PowerShell

4. **Error Recovery**
   - [ ] Test Ctrl+C during input
   - [ ] Test abrupt termination
   - [ ] Verify raw mode is restored

## Issue
- [x] cli: ketika di dashboard, blink cursor ada dipojok kanan bawah, harusnya ada di input
- [x] cli: di view kana, kasih space atas bawah antar row and instead of Seion, Dakuon, Handakuonn sequential kebawah, adjust menjadi geser parallax secara horizontal, gunakan shortcut arrow right and left or mouse input geser.
