TODO about i18n
- [ ] **P1 Data Scheme**
    - [x] check whether the CLI has a CSV export that also needs `arti_en`. (Checked: the CLI has no vocabulary CSV export; `/export` only writes progress files, and `my-words.csv` on web already includes `arti_en`. Nothing to change.)

- [ ] **P2 Translation content**
    - [ ] a native-speaker review of the vocabulary.
    - [ ] grammar `en` + `ja` fields.
    - [ ] kanji `meaningsId`.

- [ ] **P3 Quiz (the main remaining risk)**
    - [ ] Rename the directions `id-ja`/`ja-id` to `meaning-ja`/`ja-meaning`, with the meaning language following `locale`.
    - [ ] Keep old setting values, session history, and `-d` arguments working.
    - [ ] Tolerate typos and normalize answers per language, such as a/an/the.
    - [ ] Make search index meanings in the current locale.

- [ ] **P4 CLI UI**
    - [ ] grammar screens, listening, settings, and error messages (about 50 strings).
        - [x] done: Settings labels and title, GrammarBuilder footer, Pola skip message, Listening labels.
        - [ ] remaining: grammar summaries, NextStepCard, GrammarTranslate, and error messages.
    - [ ] dashboard, quiz, words, and onboarding screens. (not started)
    - [ ] command summaries in the registry, `DEFAULT_LABELS`, and `UnknownCommandError`. (not started)

- [ ] **P5 Web UI**
    - [x] Provider and `useT` hook. Decision: no Provider. Locale already lives in a global store (`useSyncExternalStore`) that also serves code outside React (routes, navigation). `useT()` in `apps/web/src/lib/i18n.ts` reads `WEB_STRINGS` for new strings; the existing `WEB_UI`/`WEB_TEXT` catalogs and `useWebUi`/`useMessages` stay as they are.
    - [x] Translate each screen, including `aria-label`s and route titles. Nav labels now come from `SHELL` via `useShellText()`; `lib/routeTitles.ts` was removed. Remaining English strings were moved to `packages/i18n/src/webStrings.ts` (id + en).
    - [x] Check the PWA manifest and regenerate the font subset. The manifest is static, so it stays `lang: en` (per-locale manifests would need a build step). The subset was regenerated; it only added `×▸▾` from existing UI code.

- [ ] **P6 Quality**
    - [x] Run text-matching tests under `locale=id` and add an English smoke test. (web: `setup.ts` pins `id` via `navigator.languages`, `JAPANIZE_TEST_LOCALE=en` switches; `test/locale-en.test.tsx` is the English smoke test)
    - [x] Check CLI and mobile layout width with English text. (CLI: `test/app/locale-en-width.test.ts` at 40 cols; web: `e2e/locale-width.spec.ts` at 360px in en-US and id-ID)
    - [ ] CLI: localize the `/words` table title and footer hints, still hardcoded Indonesian in `apps/cli/src/features/words/components/WordsTable.tsx` (`Daftar kata - …`), so `locale en` shows mixed text.