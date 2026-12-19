# Mode statis (`japanize run`)

Menjalankan **setiap command, sub-command, dan flow** tanpa CLI interaktif (tanpa Ink/TTY), supaya AI agent atau CI bisa mengujinya.
Jalurnya memakai `CommandRegistry` yang sama dengan command palette, jadi parsing argumen identik dengan mode interaktif.

```bash
pnpm -s cli:run quiz 1-2 -d ja-id -m choice -n 5 --auto correct --json
# atau, tanpa banner pnpm dan dari folder mana pun:
node --import tsx apps/cli/src/index.tsx run <perintah> [argumen] [opsi runner]
```

`pnpm -s` (silent) penting bersama `--json` agar stdout hanya berisi JSON.

## Opsi runner
Dikenali di mana pun; sisanya diteruskan ke perintah. Tidak bentrok dengan flag perintah (`-d -l -m -n --weak --due ...`). Gunakan `--` untuk memaksa sisanya jadi argumen perintah.

| Opsi                                     | Fungsi                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------- |
| `--json` / `--compact`                   | satu dokumen JSON (`--compact` = satu baris); default teks                              |
| `--fresh`                                | database sementara yang bersih, dihapus setelah selesai                                 |
| `--home <dir>`                           | folder database (setara `JAPANIZE_HOME`); dipakai bersama untuk state antar-pemanggilan |
| `--data <dir>`                           | folder kosakata; tanpa ini: env → pengaturan → `./data` → `data/` bawaan repo           |
| `--seed <n>`                             | RNG deterministik (seed yang dipakai selalu ada di `seed` JSON)                         |
| `--now <waktu>`                          | bekukan jam: ISO atau relatif `+2d`/`+3h`/`-1d` (menguji `/due`, SRS)                   |
| `--set k=v`                              | jalankan `/set k v` sebelum perintah (berulang)                                         |
| `--answer <teks>` / `--answers '<json>'` | jawaban/aksi, **satu per soal**, berurutan                                              |
| `--auto <mode>`                          | `correct` `wrong` `close` `skip` `cycle` untuk soal tanpa jawaban eksplisit             |
| `--script <file\|->`                     | banyak langkah (JSON atau teks)                                                         |
| `--bail`                                 | berhenti di galat pertama (skrip)                                                       |
| `--list`                                 | daftar semua perintah (`--json` untuk mesin)                                            |

Kode keluar: `0` semua langkah sukses · `1` ada langkah gagal · `2` salah pakai runner.

## Perintah dan sub-command
Semua perintah di registry (pohon) bisa dipanggil, termasuk sub-command, dengan token dipisah spasi persis seperti di command palette. `japanize run --list [--json]` menampilkan seluruh pohon (`path`, `runnable`, `subcommands`).

```bash
japanize run set direction ja-id          # sub-command: /set direction
japanize run set dataDir ./data/sample    # /set dataDir
japanize run help set dataDir             # detail satu perintah
japanize run set                          # grup tanpa handler -> error usage + daftar sub-command
```

- Perintah read-only mengisi `view` (words, stats, weak, history, settings, patterns, gstats, help, dashboard).
- `quiz` / `due` / `retry` / `build` / `translate` menjalankan sesi penuh dan mengisi `session`. Tanpa `--answer`/`--auto` = **preview** (soal + kunci jawaban, tidak ada yang disimpan).
- Perintah lain mengisi `logs` (pesan yang di mode interaktif tampil di dashboard).
- `/hint /skip /stop /pause /resume` hanya valid saat quiz berjalan; di luar quiz mereka menolak dengan pesan resminya, di dalam quiz dipanggil lewat aksi `:perintah` (lihat bawah).
- Perbedaan disengaja: `/restore <file>` di sini **benar-benar memulihkan** database (di mode interaktif hanya menampilkan petunjuk); `/data <folder>` dan `/set dataDir <folder>` langsung memuat folder itu.

## Jawaban per mode
- **semua mode quiz**: `:hint` `:skip` `:stop` `:pause` `:resume` = command palette quiz (dispatch lewat registry; `:pause` menyembunyikan input sampai `:resume`)
- **quiz type**: teks = jawaban · `?` petunjuk · `/skip` · `/stop`
- **quiz choice**: `1`..`N` atau `a`.. · `/skip` · `/stop`
- **quiz flash**: `""` (buka jawaban) lalu `y`/`n` · `/skip` · `/stop`
- **build**: satu string per soal berisi aksi dipisah spasi: nomor potongan (`3 1 2`) atau teks potongan, `h` hint, `u` undo, `c` clear, `s` skip. Enter implisit di akhir; susunan belum lengkap menghentikan sesi (`status: incomplete`).
- **translate**: teks jawaban; `""` = lewati.

Sesi yang jawabannya habis berstatus `incomplete`; hasil sebagian tetap tersimpan (seperti menutup layar di tengah quiz).

## Skrip (state antar-perintah)
`/retry`, `export → reset-stats → import-progress`, `backup → restore` butuh satu proses/DB. Dua format:

```text
# flow.txt — satu perintah per baris, opsi per langkah boleh dibawa
/quiz 1 -n 4 --auto wrong --seed 3
/retry --auto correct
/due --auto correct --now +2d      # jam bersifat sticky untuk langkah berikutnya
/stats
```
```json
{ "seed": 3, "now": "2026-01-01T00:00:00Z", "bail": false,
  "steps": ["/stats", { "command": "/translate id-ja 2", "answers": ["わたしはがくせいです", ""] }] }
```
`japanize run --fresh --script flow.txt --json`

## Bentuk JSON
```
{ ok, exitCode, seed, home, dataDir, steps: [
  { ok, input, command, args, logs[], screen, view|null, session|null,
    error: { kind: "unknown-command"|"usage"|"internal", message, hint?, stack? }|null, exit } ] }
```
`session.kind`: `quiz` (`questions`, `events`, `results`, `summary`, `status`, `recordedSessionId`), `build`, `translate` (`items[].grade`, `summary`, `status`).

## Test e2e
`pnpm test:e2e` (`apps/cli/test/static-e2e.test.ts`) men-spawn proses CLI sungguhan untuk setiap command/sub-command di registry, dalam mode JSON dan teks, lalu memastikan keluarannya tidak kosong, stderr bersih, dan kode keluarnya benar. State (stats, weak, history, backup, export, dsb.) disiapkan lewat `--script`. Command baru wajib punya kasus di `CASES`, kalau tidak test cakupan gagal. Hasil tiap pemanggilan dicatat lewat logger ke `logs/japanize-<tanggal>.log` (folder lain: env `JAPANIZE_E2E_LOG_DIR`).
