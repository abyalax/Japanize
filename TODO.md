## P0. Issue
- [x] ketika melakukan pencarian di /words, kemudian masukkan / key di pencarian, semua input ikut tertrigger, harusnya hanya di command pallete, search mati dulu
- [x] replace / prefix or auto add / prefix on command pallete.
- [x] kembalikan fungsionalitas bawaan typing, ketika mengetik command pallete or everything, for example delete key, select text, copy, paste, etc. pertimbangkan membuat useInput reusable untuk handle ini
- [x] integrasikan fuzy search di command pallete, dan auto select atau complete hint paling atas, misal baru mengetik /wor, kemudian hint muncul paling atas command /words, ketika di enter auto complete it ke /words
- [x] di command yang masih belum bisa dijalankan, jika dijalankan beri info memang belum implement / segera hadir / preview feature
- [x] command pallete ketika baru masuk ke apps harusnya diatas, tepat dibawah text `Coba /quiz, /words, /stats. 
- [x] Header harus auto compact sisa 1 line paling atas, ketika masuk ke view tertentu, misal /words, /quiz.
- [x] cli: di beberapa command seperti /lessons dan /kalimat sub command atau option available nya tidak muncul di suggestion.
- [x] cli: history command harusnya disimpan dan bisa di reuse seperti behavior terminal, klik arrow key top and bottom untuk gunakan history command yang diexecute
- [x] cli: ketika masuk kedalam quiz, history command harus hidden 
- [x] cli: ketika di pencarian words/ dan saya masukan input IME Japanise, previewnya muncul di pojok bawah, bukan di input yang seharusnya.
- [x] cli: di pencarian global, input IME text japanize, preview dan pop up suggestion IME ada dipojok bawah, harusnya sesuai dengan lokasi inputnya    
- [ ] cli: ketika di dashboard, blink cursor ada dipojok kanan bawah, harusnya ada di input
- [ ] cli: di view kana, kasih space atas bawah antar row and instead of Seion, Dakuon, Handakuonn sequential kebawah, adjust menjadi geser parallax secara horizontal, gunakan shortcut arrow right and left or mouse input geser.

## P0. Feature
- [x] cli: proper scroll mouse/touchpad support untuk action/shortuct arrow key, horizontal or vertical 
- [x] cli: integrate to view hiragana & katakana and remember huruf ini, ke onboarding atau learning path
- [x] create hiragana & katakana, dokuon handakuon, youon with romaji view
- [x] create quiz for test memory user for hiragana katakana and all.
- [x] make content inside cards quiz much bigger to enhance UI/UX
- [x] untuk pilihan ganda, buat pilihan yang menjebak, misal "hari kamis" maka pilihan gandanya ya list hari, jadi tidak bisa ditebak hanya dari pola akhir kata youbi
- [x] ketika masuk ke command pallete leaf node, for example /set theme default|agentic|colorize munculkan autocomplete or options to only availbale option
- [x] buat jalur untuk membuat quick global shortcut, for example di dashboard, kemudian ingin cari kata di kosakata, user tinggal tekan CTRL + Shift + F langsung masuk ke pencarian kata global (buat option untuk switch jp-id), dan hasil pencarian muncul realtime semua list, bukan single result, gunakan fuse. quick global shortcut tidak hanya untuk pencarian, bisa untuk theme TUI, etc.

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

## P5. Web
- [ ] P5.1 Lihat `apps/web/README.md` untuk catatan rencana
    - [ ] P5.1.1 Persistensi IndexedDB
    - [ ] P5.1.2 Audio (Web Audio API / HTMLAudioElement)
    - [ ] P5.1.3 UI React DOM
    - [ ] P5.1.4 Offline / PWA

## P6. Onboarding [See Docs](./docs/onboarding/onboarding-plan.md)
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

## P7. Dashboard [See Docs](./docs/dashboard/dashboard-plan.md)
- [ ] P7.1 Kontrak dan paket
    - [ ] P7.1.1 Skeleton packages/dashboard (model, ports, tsconfig, test runner, registry ReportProvider)
- [ ] P7.2 Agregat
    - [ ] P7.2.1 Streak hari, heatmap bucket (daily/weekly/monthly), fast recall, forecast due
    - [ ] P7.2.2 Format angka, durasi, tanggal + tes murni (now diinjeksi)
- [ ] P7.3 Report
    - [ ] P7.3.1 Overview, Vocabulary, Grammar, Review, History sebagai provider + view-model
    - [ ] P7.3.2 Report unavailable (Kanji) dan widget "-" dengan alasan
- [ ] P7.4 Flow
    - [ ] P7.4.1 State machine tab, granularity, seleksi, refresh, activate()
- [ ] P7.5 Adapter dan persistensi (apps/cli)
    - [ ] P7.5.1 Adapter port dari core, database, shared
    - [ ] P7.5.2 Schema v5: tabel grammar_attempts + index (grammar_attempts.at, quiz_answers.answered_at), isi dari recordGrammarAttempt
    - [ ] P7.5.3 Export / import grammar-attempts.csv + key settings profile.name / profile.handle
- [ ] P7.6 UI CLI
    - [ ] P7.6.1 Layar Stats bertab (80 kolom) dan layout ringkas (60 kolom)
    - [ ] P7.6.2 Strip ringkasan di Home + routing /stats [report]
- [ ] P7.7 Mode statis + tes
    - [ ] P7.7.1 japanize run stats [report] [--period] [--json]
