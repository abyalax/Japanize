# japanize 言葉

CLI Interactive Quiz untuk belajar kosakata & tata bahasa Jepang. Ink + React,
SQLite untuk versi CLI; versi web (IndexedDB, offline) masih **hold / planning only**
(lihat `apps/web/README.md`).

Fitur minimum mengacu ke https://github.com/abyalax/CLI---Kosakata-Japanese (REPL
Python), diport bertahap ke monorepo TypeScript ini sesuai `docs/todo/TODO.md`.

## Struktur

```
japanize/
├── data/                  contoh data kecil + panduan format (lihat data/README.md)
├── docs/todo/TODO.md      checklist 5 fase pengembangan
├── apps/
│   ├── cli/               Ink app (Phase 1 sudah jalan)
│   └── web/                HOLD — planning only
└── packages/
    ├── core/              vocabulary (parser), kana/grammar/srs (stub), analytics
    ├── database/          schema SQLite + repositories (better-sqlite3)
    ├── shared/            types, validation, constants, command registry generik
    └── hooks/             useVocabulary (jalan), useQuiz/useProgress (stub Phase 2)
```

## Menjalankan (Phase 1)

```bash
pnpm install

# arahkan ke folder data kosakata kamu (Windows PowerShell)
$env:JAPANIZE_DATA = "C:\Users\abya\OneDrive\Documents\Jepang\Kosakata"

pnpm cli
```

Tanpa `JAPANIZE_DATA`, japanize memakai `data/sample` (contoh kecil, 2 pelajaran) bawaan
repo ini supaya dashboard tetap bisa diuji.

Dalam Ink app:
- `/` atau `:` membuka command palette, `?` membuka `/help`, `Esc` kembali ke dashboard.
- Perintah Phase 1 yang sudah jalan: `/data`, `/lessons`, `/help`, `/clear`, `/exit`.
- `/quiz`, `/set`, `/stats` masih stub (Phase 2) — mengetiknya akan memberi tahu status
  itu, bukan error diam-diam.

Database SQLite disimpan di `~/.japanize/japanize.db` (ubah lokasi dengan env
`JAPANIZE_HOME`).

## Catatan implementasi

- `better-sqlite3` perlu kompilasi native saat `pnpm install` (butuh toolchain build —
  di Windows biasanya Visual Studio Build Tools / `windows-build-tools`).
- Package di `packages/*` belum punya langkah build terpisah — dikonsumsi langsung
  sebagai source TypeScript lewat `tsx` (lihat `apps/cli` script `dev`). Build step
  (`tsc`/bundling) ditambahkan di Phase 5 (Extensibility) kalau perlu dipublish/dipaketkan.
- Lihat `docs/todo/TODO.md` untuk status tiap fase, dan docstring `TODO(Phase N...)` di
  file-file stub (`packages/core/src/kana`, `grammar`, `srs`, `packages/hooks/src/useQuiz.ts`,
  dst.) untuk referensi logic Python yang jadi acuan porting berikutnya.
