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
    - [ ] Provider and `useT` hook. The current code uses `useMessages`/`useLocale` instead, so this may need a decision.
    - [ ] Translate each screen, including `aria-label`s and route titles.
    - [ ] Check the PWA manifest and regenerate the font subset.

- [ ] **P6 Quality**
    - [ ] Run text-matching tests under `locale=id` and add an English smoke test.
    - [ ] Check CLI and mobile layout width with English text.