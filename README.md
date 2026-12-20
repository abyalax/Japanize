# japanize 言葉

CLI Interactive Quiz untuk belajar kosakata & tata bahasa Jepang. Ink + React,
SQLite untuk versi CLI; versi web (IndexedDB, offline) masih **hold / planning only**
(lihat `apps/web/README.md`).

Fitur minimum mengacu ke https://github.com/abyalax/CLI---Kosakata-Japanese (REPL Python), diport bertahap ke monorepo TypeScript ini sesuai `docs/todo/TODO.md`.

## Struktur

```
japanize/
├── data/                  contoh data kecil + panduan format (lihat data/README.md)
├── docs/todo/TODO.md      checklist 5 fase pengembangan
├── apps/
│   ├── cli/               Ink app (P0 Core CLI + P1 Learning Engine sudah jalan)
│   └── web/                HOLD — planning only
└── packages/
    ├── core/              vocabulary (parser), kana, quiz engine, analytics (StatsStore); srs masih stub
    ├── grammar/           grammar engine: loader grammar.json, builder, translation (lihat packages/grammar/README.md)
    ├── sentences/         engine pola kalimat (slot-filling), data dari lesson.json
    ├── database/          schema SQLite + repositories (better-sqlite3)
    ├── shared/            types, validation, constants, command registry generik
    └── hooks/             useVocabulary, useQuiz, useProgress, useSentenceBuilder, useTranslationSession, useGrammarStats
```

## Menjalankan

```bash
pnpm install

# arahkan ke folder data kosakata kamu (Windows PowerShell)
$env:JAPANIZE_DATA = "C:\Users\abya\OneDrive\Documents\Jepang\Kosakata"

pnpm cli
```

Tanpa `JAPANIZE_DATA`, japanize memakai `data/sample` (contoh kecil, 2 pelajaran) bawaan
repo ini supaya dashboard tetap bisa diuji.

Dalam Ink app:
- `/` atau `:` membuka command palette, `?` membuka `/help`. `Esc` di palette menghapus teks dan sarannya (saat kosong, menutup palette); `Esc` di layar lain kembali ke dashboard dalam satu tekanan.
- Subperintah bersarang: ketik `/build ` atau `/patterns ` di palette untuk melihat pilihannya. Saat `/build` berjalan: `/build hint`, `/build skip`, `/build undo`, `/build clear`.
- Perintah yang sudah jalan:

  | Perintah                                                                                                            | Fungsi                                                                                                                                                      |
  | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `/quiz [pelajaran] [-d arah] [-l pelajaran] [-m mode] [-n jumlah] [--weak] [--no-shuffle] [--no-typo] [--no-hints]` | Mulai quiz. Arah: `id-ja`, `ja-id`, `mixed`; mode: `type`, `choice`, `flash`; pelajaran: `all`, `1`, `1,3`, `2-4`. Contoh: `/quiz 1-2 -d ja-id -m pg -n 10` |
  | `/retry`                                                                                                            | Ulangi kata yang salah dari quiz terakhir                                                                                                                   |
  | `/words [N]`                                                                                                        | Daftar pelajaran, atau isi pelajaran N                                                                                                                      |
  | `/add N jepang \| indonesia`                                                                                        | Tambah kata (romaji untuk teks Jepang otomatis jadi kana)                                                                                                   |
  | `/edit N no jepang \| indonesia`, `/rm N no`                                                                        | Ubah / hapus kata buatan sendiri (kata dari file tidak bisa diubah dari aplikasi)                                                                           |
  | `/stats`                                                                                                            | Total jawaban, kata lemah, sesi terakhir                                                                                                                    |
  | `/patterns [id]`                                                                                                    | Daftar pola grammar, atau detail satu pola                                                                                                                  |
  | `/build [id-pola] [jumlah]`                                                                                         | Latihan susun kalimat. `1-9` pilih potongan, `u` undo, `c` kosongkan, `h` petunjuk, `s` lewati, Enter kirim                                                 |
  | `/translate [id-ja\|ja-id] [id-pola] [jumlah]`                                                                      | Latihan terjemahan kalimat (Enter kosong = lewati)                                                                                                          |
  | `/kalimat [id-pola] [jumlah]`                                                                                       | Latihan mengetik kalimat dari pola (`lesson.json` + `kosakata.csv`). Enter kirim, Enter kosong = lewati. Alias: `/sentence`                                 |
  | `/gstats`                                                                                                           | Akurasi per pola grammar dan kesalahan terakhir                                                                                                             |
  | `/import <folder>`                                                                                                  | Impor deck kosakata kustom (folder berisi `kosakata.csv`/`lesson.json`) dan gabungkan ke database                                                           |
  | `/export [folder]`                                                                                                  | Ekspor progres (statistik kata/grammar, sesi quiz, pengaturan) ke CSV/JSON — default `~/.japanize/exports/<waktu>`                                          |
  | `/import-progress <folder>`                                                                                         | Gabungkan progres dari folder hasil `/export` (upsert, aman dijalankan ulang)                                                                               |
  | `/backup [folder]`                                                                                                  | Salin file database aktif ke folder backup — default `~/.japanize/backups`                                                                                  |
  | `/restore <file-backup>`                                                                                            | Pulihkan database dari backup lewat flag CLI `japanize --restore <file-backup>` (bukan command di tengah sesi)                                              |
  | `/data`, `/lessons`, `/help`, `/clear`, `/exit`                                                                     | Utilitas                                                                                                                                                    |

- Selama quiz: ketik jawaban lalu Enter. Jawaban Jepang boleh kana, katakana, atau romaji
  (`kenkyuusha`, `konpyuuta-`); jawaban Indonesia menoleransi typo kecil. `?` = hint,
  `/skip` = lewati, `/stop` atau `Esc` = hentikan. Mode pilihan ganda: ketik angka/huruf;
  flashcard: Enter membuka jawaban lalu `y`/`n`. Di ringkasan, tekan `y` atau `N` untuk memilih (huruf yang dipilih disorot), lalu Enter; tanpa pilihan, Enter = N (kembali ke dashboard).
- `/set` masih stub (belum masuk P1).

Database SQLite disimpan di `~/.japanize/japanize.db` (ubah lokasi dengan env
`JAPANIZE_HOME`). Kata dari file markdown di-import ulang tiap start; kata yang ditambah lewat
`/add`, statistik, dan riwayat sesi tetap tersimpan.

## Tes

```bash
pnpm typecheck
pnpm test      # node:test + tsx (core, database, dan e2e Ink di apps/cli)
```

## Catatan implementasi

- `better-sqlite3` perlu kompilasi native saat `pnpm install` (butuh toolchain build —
  di Windows biasanya Visual Studio Build Tools / `windows-build-tools`).
- Package di `packages/*` belum punya langkah build terpisah — dikonsumsi langsung
  sebagai source TypeScript lewat `tsx` (lihat `apps/cli` script `dev`). Build step
  (`tsc`/bundling) ditambahkan di Phase 5 (Extensibility) kalau perlu dipublish/dipaketkan.
- Lihat `TODO.md` (P0–P5) untuk status tiap fase, dan docstring `TODO(...)` di file stub
  (`packages/grammar`, `srs`) untuk referensi logic Python yang jadi acuan porting berikutnya.

## Mode statis untuk AI agent / CI

`japanize run <perintah> [argumen]` menjalankan setiap command, sub-command, dan flow tanpa CLI interaktif, dengan keluaran `--json`, jawaban lewat `--answer`/`--auto`, `--seed`, `--now`, dan skrip multi-langkah. Lihat [docs/static-cli.md](docs/static-cli.md).
