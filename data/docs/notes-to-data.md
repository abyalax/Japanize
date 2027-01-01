# Catatan Obsidian → data aplikasi

`scripts/md2japanize.mjs` membaca catatan Markdown (Obsidian) lalu memperbarui `data/grammar.json` dan `data/lesson.json`. `kosakata.csv` tetap diedit langsung (atau lewat agent).

## Cara pakai

```bash
pnpm install                                  # sekali saja
pnpm notes:check --notes ~/vault/MinnaNoNihongo   # hanya memeriksa, tidak menulis apa pun
pnpm notes:build --notes ~/vault/MinnaNoNihongo   # menulis JSON + _Indeks Catatan.md
```

- Folder catatan juga bisa diatur sekali lewat env `JAPANIZE_NOTES` (bawaan: `notes/` di root repo).
- `--data <folder>` mengganti folder data (bawaan: `data/`).
- **Guard kosakata:** setiap kata Jepang di `grammar.json` dan `lesson.json` (data lama maupun baru) harus
  ada di `kosakata.csv`, termasuk `varian:` di kolom notes; kalau tidak, hasilnya error. Tanpa folder catatan,
  `pnpm notes:check` tetap memeriksa data yang sudah ada.
- Skrip hanya menulis bila **0 error**. Hasilnya sudah diperiksa dengan loader asli aplikasi (`loadGrammarFromJson`, `loadPolaFromJson`, `loadDeck`).
- Menjalankan ulang aman: pola dicocokkan lewat `id`, contoh yang sama diperbarui di tempatnya, contoh baru ditambahkan di akhir.

## Alur kerja

1. Berikan [agentic-notes.md](agentic-notes.md), `kosakata.csv`, dan kalimat mentah ke AI agent.
2. Simpan `Lesson NN.md` hasilnya di folder catatan, dan tambahkan baris kosakata ke `data/kosakata.csv`.
   - **Untuk verb**: tulis dalam **dictionary form** (bentuk kamus), bukan bentuk ます
   - Isi kolom `verb_group` (`ru-verb`, `u-verb`, atau `irregular`)
3. `pnpm notes:check`, perbaiki sampai 0 error, lalu `pnpm notes:build`.
4. Muat ulang deck di aplikasi (`/data <folder>` atau restart).

## Format ringkas

```markdown
---
lesson: 7
title: Memberi dan Menerima
pages: [74]
jlpt: N5
introduces: [で（alat）]
---

## 7.1 Menyatakan alat dengan で

%% japanize
{"id":"n-de-tool"}
%%

**Pola**
- {pelaku} は {alat} で {benda} を {kata_kerja}

**Contoh**
- わたし は えんぴつ で ほん を かきます。
  Saya menulis buku dengan pensil.

**Catatan**
- **で（alat）** menandai alat atau cara.
```

Aturan lengkap (slot, `pola_id`, kosakata, penjelasan tidak berulang) ada di [agentic-notes.md](agentic-notes.md).

## Error yang umum

| Pesan                                              | Perbaikan                                                     |
| -------------------------------------------------- | ------------------------------------------------------------- |
| `kosakata.csv: Baris N: jumlah kolom tidak sesuai` | Kutip nilai yang berisi koma: `"guru, dosen"`                 |
| `"X" baru diajarkan di lesson M`                   | Ganti kata, atau pindahkan contoh ke lesson M atau sesudahnya |
| `"X" sudah dijelaskan di Lesson NN.md`             | Ganti penjelasan dengan `Lihat [[...]]`                       |
| `ja tidak cocok dengan signature pola`             | Tambahkan bullet Pola yang sesuai, atau perbaiki kalimat      |
| `pola_id N sudah dipakai topik "..."`              | Pakai angka terbesar di `lesson.json` + 1                     |
