# Japanize Web — Rencana UI

Tujuan: versi web di `apps/web` tampil sama dengan desain yang sudah disetujui, dimulai dari mobile.

## 1. Sumber kebenaran

Jika ada yang bertentangan, urutan di bawah yang menang.

1. **Desain yang diexport** (HTML dari Claude Design, [artifact](https://claude.ai/artifact/UMo2EBZSEmrhUSuZJ8aqc9)). Simpan di `apps/web/docs/design/` dan jangan diedit manual di repo.
2. **`ui-tokens.css`**, CSS yang sama dengan yang dipakai desain (token dark sudah ada di dalamnya).
3. **Dokumen ini**, untuk struktur, navigasi, dan hal yang tidak tergambar di desain.

Perubahan visual dilakukan di desain dulu, diexport ulang, baru diubah di kode.

## 2. Batasan global

- Mobile-first, acuan frame **390×844**. Desktop **ditahan** (bagian 9).
- Desain hanya light. Dark diimplementasi di kode lewat class `dark` pada `<html>`, tanpa warna baru di komponen.
- Warna selalu lewat CSS variable. Tidak ada hex di file komponen.
- Stack: React DOM, Vite (usulan), **Tailwind 3.4.x** (desain dikompilasi dengan 3.4.17; v4 mengubah default sehingga hasil bisa bergeser).
- Font: Inter 400/500/600/700 dan Noto Serif JP 500/600/700 (`.font-jp`). Self-host (mis. `@fontsource`) agar jalan offline.
- Teks UI berbahasa Inggris mengikuti desain (lihat keputusan terbuka).

Urutan CSS harus seperti ini supaya utility Tailwind bisa menimpa class komponen (butuh plugin `postcss-import`):

```css
@import "tailwindcss/base";
@import "tailwindcss/components";
@import "./ui-tokens.css";
@import "tailwindcss/utilities";
```

## 3. Ukuran

| Hal                       | Nilai                                                        |
| ------------------------- | ------------------------------------------------------------ |
| Padding konten            | `px-4 py-5`, jarak antar blok `space-y-4`                    |
| Radius card               | `rounded-2xl` (16px)                                         |
| Radius tombol, row, input | `rounded-xl` (12px)                                          |
| Header                    | `h-16` (64px), `px-4`                                        |
| Tombol ikon header        | 44×44 (`w-11 h-11`)                                          |
| Ikon                      | SVG outline 22px, stroke 2                                   |
| Teks isi                  | `text-sm`, meta `text-xs`, judul section `text-lg font-bold` |
| Prompt latihan            | `font-jp text-4xl font-semibold`                             |

## 4. Komponen

Buat di `apps/web/src/components`. Halaman hanya menyusun komponen ini.

| Komponen                 | Class dari desain                                                                                | State                            |
| ------------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------- |
| `Button`                 | `btn-primary` / `btn-secondary`, `rounded-xl py-3 text-sm font-semibold w-full`                  | hover, disabled                  |
| `Card`                   | `surface-card rounded-2xl p-5 space-y-4`                                                         |                                  |
| `SoftTile` (statistik)   | `surface-soft rounded-xl p-4`                                                                    |                                  |
| `SectionHeading`         | `text-lg font-bold` warna primary, subjudul `text-sm` muted                                      |                                  |
| `ListRow`                | `surface-card rounded-xl p-4`; judul `font-jp font-semibold`, subjudul dan nilai kanan `text-xs` |                                  |
| `PillGroup`              | `pill-btn px-4 py-2 rounded-xl text-xs`                                                          | `selected`                       |
| `TextInput`              | `surface-card rounded-xl w-full px-4 py-3 text-sm`                                               | wajib punya `aria-label`         |
| `ProgressBar`            | `progress-track h-2` + `progress-fill`                                                           |                                  |
| `BigPrompt`              | rata tengah, `py-6`                                                                              |                                  |
| `CharGrid` (kana, kanji) | `grid grid-cols-5 gap-2`, sel `surface-card rounded-xl py-2`                                     |                                  |
| `AnswerButton`           | `answer-btn`                                                                                     | `correct`, `incorrect`, `dimmed` |
| `CategoryCard`           | `category-card`                                                                                  | `selected`                       |
| `Toggle`                 | `toggle-track` + `toggle-thumb`, `role="switch"`                                                 | `active`, `aria-checked`         |

## 5. App shell dan navigasi

Susunan: header, `<main>` yang scroll, lalu bottom nav yang diam di bawah. Tinggi shell `100dvh`.

**Header**
- Dashboard: tombol menu, logo, tombol search.
- Halaman lain: tombol back, judul, tombol menu.
- Quiz dan Result: tanpa header.

**Bottom nav** (5 item, grid 5 kolom): Home, Words, **Quiz**, Review, Stats.
- Quiz berupa tombol bulat `w-16 h-16`, naik `-mt-7`, border 4px warna surface.
- Item aktif warna primary, lainnya muted. Halaman di luar 5 item tidak punya item aktif.
- Review punya titik notifikasi (`--error-border`), tampil hanya jika ada item jatuh tempo.
- Tambahkan `padding-bottom: env(safe-area-inset-bottom)`.
- Disembunyikan di `SESSION_ROUTES` (`quiz`, `build`, `translate`, `pola`), `kanaquiz`, dan layar hasil.

**Sidebar (drawer)**: lebar 300px, scrim `rgba(44,42,41,.4)`, item `h-11`. Tutup lewat scrim, Esc, atau pindah halaman. Fokus keyboard terkunci di dalam saat terbuka.

| Grup       | Isi                                                                  |
| ---------- | -------------------------------------------------------------------- |
| Study      | Learn, Sentences, Grammar, Patterns, Build, Translate, Pattern drill |
| Characters | Kana, Kana quiz, Kanji                                               |
| Progress   | History, Weak words, Grammar stats                                   |
| More       | Search, Settings, Help                                               |

**Router**: pakai `@japanize/router` (`ROUTE_IDS`, `PATHS`, `buildRoutes({ views, Layout, ErrorView })`). `views` bertipe `Record<RouteId, ComponentType>`, jadi halaman yang belum dibuat akan gagal typecheck.

## 6. Peta halaman

| Route                       | File desain (`.dc.html`) | Isi utama                                                           |
| --------------------------- | ------------------------ | ------------------------------------------------------------------- |
| `dashboard`                 | Main                     | pilihan kategori, level, panjang sesi, toggle, mulai                |
| `words`                     | Words                    | filter, pill lesson, daftar kata, tambah kata                       |
| `quiz`                      | Quiz, Hasil              | progress, prompt, pilihan jawaban; ringkasan dan item salah         |
| `review`                    | Review                   | jumlah jatuh tempo, daftar                                          |
| `stats`                     | Statistik                | 3 tile angka, item lemah                                            |
| `learn`                     | Learn                    | langkah terpandu                                                    |
| `sentences`                 | Sentences                | **usulan**, CLI masih placeholder                                   |
| `grammar`                   | Grammar                  | **usulan**, CLI masih placeholder                                   |
| `kanji`                     | Kanji                    | **usulan**, CLI masih placeholder                                   |
| `patterns`                  | Patterns                 | cari pola, akurasi                                                  |
| `build`                     | Susun                    | susun potongan kalimat                                              |
| `translate`                 | Translate                | arah, prompt, input                                                 |
| `pola`                      | Pola                     | ketik kalimat penuh                                                 |
| `kana` / `kanaquiz`         | Kana / KanaQuiz          | tabel / latihan romaji                                              |
| `weak`, `history`, `gstats` | Weak, History, GStats    | daftar                                                              |
| `search`                    | Search                   | input, filter tipe, hasil                                           |
| `settings`                  | Settings                 | semua field `Settings` di `@japanize/shared` yang relevan untuk web |
| `help`                      | Help                     | daftar bantuan                                                      |
| (drawer)                    | Sidebar                  | navigasi                                                            |

Review juga masih placeholder di CLI, jadi layarnya usulan. Semua angka dan kata di desain adalah data contoh.

## 7. State yang belum ada di desain

Desain hanya menggambar kondisi terisi. Pakai aturan ini, tanpa gaya baru.

| State                    | Aturan                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| Kosong                   | `Card` berisi satu kalimat dan satu tombol aksi (mis. "No weak words yet" + "Start quiz") |
| Loading                  | blok `surface-soft` seukuran `ListRow`                                                    |
| Error                    | `Card` dengan warna `--error-*` dan tombol "Try again"                                    |
| Jawaban benar/salah      | `answer-btn.correct` / `.incorrect`, lainnya `.dimmed`, plus teks, bukan warna saja       |
| Tambah kata, import deck | bottom sheet berisi `TextInput` dan `Button`. Desain dulu sebelum dikode                  |

## 8. Aksesibilitas dan hal yang harus dijaga

- **Kontras**: `--text-muted` light memakai `#6B6967` (≥ 4.5:1 di `--bg`, `--surface`, dan `--surface-soft`). Artboard masih `#7D7B79`; samakan saat export berikutnya.
- **Target sentuh**: pill (sekitar 32px) dan toggle (24px) lebih kecil dari 44px. Perbesar area klik tanpa mengubah tampilan.
- **IME Jepang**: Enter saat konversi tidak boleh mengirim jawaban (cek `event.nativeEvent.isComposing`).
- **Teks panjang**: kalimat Jepang dan arti bahasa Indonesia harus wrap, tidak terpotong.
- **Audio**: jika suara `ja-JP` tidak tersedia, sembunyikan atau nonaktifkan tombol dengar.
- **Offline**: setelah load pertama, font, data, dan halaman tetap jalan.

## 9. Desktop (DITAHAN)

Semua navigasi pindah ke sidebar, bottom nav hilang. Tiga mode, dipilih di Settings:

- **Inset**: tertanam di layout, dengan margin dan sudut membulat.
- **Floating**: melayang, dengan border dan shadow.
- **Sidebar**: standar, melekat di sisi layar.

Belum ada desainnya, jadi jangan dikode dulu. Simpan daftar menu sebagai satu konstanta agar drawer mobile dan sidebar desktop memakai sumber yang sama.

## 11. Keputusan terbuka

| Pertanyaan                                                             | Default jika belum diputuskan                         |
| ---------------------------------------------------------------------- | ----------------------------------------------------- |
| Dashboard desain memakai kategori dan level JLPT, data repo per lesson | Ganti kartu kategori menjadi kartu lesson, gaya tetap |
| Bahasa UI: Inggris (desain) atau Indonesia (CLI)                       | Inggris, arti kata tetap Indonesia                    |
| Warna muted                                                            | Sudah diganti ke `#6B6967` (P15.2.1)                  |
| Letak pilihan theme (header desain tidak punya toggle)                 | Taruh di Settings                                     |
