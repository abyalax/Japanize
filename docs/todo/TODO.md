# TODO — japanize

Status per milestone. Dicentang = sudah ada implementasi jalan di repo ini (bukan cuma
kerangka folder).

## Phase 1 — Core CLI
- [x] Ink application shell (`apps/cli/src/App.tsx`, `index.tsx`)
- [x] Command palette ("/" atau ":", lihat `components/CommandPalette.tsx` + `@japanize/shared` CommandRegistry)
- [x] Keyboard navigation (`useInput` di `App.tsx`: "/", ":", "?", Esc)
- [x] Dashboard (`screens/Dashboard.tsx`) — status deck, masalah pairing, log perintah
- [x] SQLite persistence (`packages/database`: schema, client, vocabularyRepository, settingsRepository)
- [x] Parser data kosakata (`packages/core/src/vocabulary`, port dari `loader.py` + `text.py`)

## Phase 2 — Learning Engine
- [x] Vocabulary database — *(skema v2 + CRUD `/words` `/add` `/edit` `/rm`)*
- [x] Kana recognition (port `kosakata/core/kana.py` -> `packages/core/src/kana`)
- [x] Interactive quiz (port `kosakata/core/quiz.py` -> `packages/core`, lalu `useQuiz` di `packages/hooks`)
- [x] Answer feedback (layar Quiz di `apps/cli/src/screens`)
- [x] Progress tracking (`useProgress`, `statsRepository.recordQuizSession`)

## Phase 3 — Grammar Engine
- [ ] Grammar pattern database (`packages/core/src/grammar`)
- [ ] Sentence builder
- [ ] Translation exercise
- [ ] Mistake tracking

## Phase 4 — Immersive Experience
- [ ] Audio pronunciation (OS audio player di CLI)
- [ ] Sound effects
- [ ] Animated progress (Ink)
- [ ] Advanced dashboard
- [ ] SRS scheduling (`packages/core/src/srs`, kolom `word_stats.due_at` sudah ada di skema)

## Phase 5 — Extensibility
- [ ] Import/export
- [ ] Custom quiz packs
- [ ] Plugin architecture
- [ ] Backup and restore

## Web (HOLD — planning only)
- [ ] Lihat `apps/web/README.md` untuk catatan rencana (IndexedDB, Web Audio API, React DOM)
