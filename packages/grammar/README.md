# @japanize/grammar

Grammar engine untuk latihan pola tata bahasa (*pola*): sentence builder (susun potongan kalimat),
latihan terjemahan dua arah, dan penilaian jawaban. Dipisah dari `@japanize/core` supaya bisa dipakai
dan dites sendiri, seperti `@japanize/sentences`.

**Scope:** logika murni tanpa React/Ink dan tanpa akses filesystem. Pemuatan berkas dilakukan host:
CLI membaca `grammar.json` lalu memberikan teksnya ke `loadGrammarFromJson`.

## Data

Pola bawaan ada di `data/grammar.json` (repo root). Format dan aturan validasinya ada di
`data/PANDUAN-DATA.md` bagian 7. Contoh `id` ("`n-wa-n-desu#1`") dibuat dari posisi, bukan ditulis
di berkas, sehingga id contoh dan statistik yang tersimpan tetap stabil.

## API

- `loadGrammarFromJson(text)` — parse + validasi; melempar `GrammarDataError` dengan semua masalah sekaligus.
- `validatePattern(pattern)` — daftar masalah struktur satu pola (kosong = valid).
- `findPattern`, `allExamples`, `matchesPattern`, `canonSentence`, `MAX_TOKENS`.
- Builder: `createBuilderExercise`, `judgeArrangement`, `acceptedOrders`, `nextHint`.
- Translation: `createTranslationExercise`, `judgeTranslation`.
- Sesi: `pickExamples`, `summarizeSession`, `DEFAULT_SESSION_SIZE`.
- Utilitas: `shuffle`, `GrammarGrade`, `GrammarAttempt`, `Rng`.

Normalisasi romaji/kana (`kana.canonJa`) berasal dari `@japanize/core` dan disambungkan lewat
opsi `canon` oleh host; paket ini sendiri tidak bergantung pada `@japanize/core`.

## Tes

```sh
pnpm --filter @japanize/grammar test
```
