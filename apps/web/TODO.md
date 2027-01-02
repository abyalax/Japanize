# TODO — Slicing Desain Japanize Web

Acuan visual: `apps/web/docs/preview/`. Aturan UI: `ui-plan.md`. Token: `ui-tokens.css`.

## P0. Base arsitektur

- [x] P0.1 Scaffold `apps/web`
    - [x] P0.1.1 Vite + React 19.3.1 + TypeScript, `tsconfig` extend root
    - [x] P0.1.2 Script `dev`, `build`, `typecheck`, `test` (ganti placeholder HOLD)
    - [x] P0.1.3 Alias `@/` → `src/`
- [x] P0.2 Struktur folder (mengikuti pola `apps/cli/src`)
    - [x] P0.2.1 `app/` (providers, router), `layouts/`, `styles/`
    - [x] P0.2.2 `components/ui/` (shadcn) dan `components/` (komponen desain)
    - [x] P0.2.3 `features/<nama>/{screens,components,hooks}`
    - [x] P0.2.4 `data/` (repository), `lib/`
    - [x] P0.2.5 Aturan impor: `features` boleh impor `components`, `data`, `lib`; tidak saling impor antar fitur
- [x] P0.3 Paket bersama aman untuk browser
    - [x] P0.3.1 `@japanize/core`: barrel mengekspor `vocabulary/loader.ts` yang memakai `node:fs`; pisahkan lewat subpath export
    - [x] P0.3.2 `@japanize/shared`: pisahkan `logger` ke `@japanize/shared/logger` (`registry` ternyata tidak memakai `node:`)
    - [x] P0.3.3 `@japanize/hooks`: `useGrammarStats` mengimpor `@japanize/database` (better-sqlite3); ganti dengan interface repository yang di-inject
    - [x] P0.3.4 Pastikan CLI tetap lolos `pnpm test` setelah pemisahan
- [x] P0.4 Test
    - [x] P0.4.1 Vitest + Testing Library (usulan)
    - [x] P0.4.2 Screenshot Playwright 390×844

## P1. Design token dan theme

- [x] P1.1 Tailwind 3.4.17
    - [x] P1.1.1 `darkMode: 'class'`, `postcss-import`, urutan CSS sesuai `ui-plan.md`
    - [x] P1.1.2 `styles/tokens.css` dari `ui-tokens.css`
    - [x] P1.1.3 Petakan warna ke config sebagai `var(--...)`: `bg`, `surface`, `surface-soft`, `border`, `primary`, `ink`, `success`, `error`
    - [x] P1.1.4 Font self-host: Inter dan Noto Serif JP
- [x] P1.2 Jembatan token ke shadcn
    - [x] P1.2.1 `accent` shadcn → `--surface-soft`; `muted-foreground` → `--text-muted` (arti `accent` di desain berbeda)
    - [x] P1.2.2 Warna `sidebar-*` → token di atas
    - [x] P1.2.3 Token berupa hex, jadi ubah `hsl(var(--x))` bawaan menjadi `var(--x)`; hindari modifier opacity seperti `bg-primary/10`
- [x] P1.3 Toggle theme
    - [x] P1.3.1 `ThemeProvider` + `useTheme` (`light`, `dark`, `system`; default `light`)
    - [x] P1.3.2 Script kecil di `index.html` agar tidak berkedip saat load
    - [x] P1.3.3 Simpan di `localStorage` (try/catch), ikuti perubahan sistem saat `system`
    - [x] P1.3.4 `ThemeToggle` di Settings dan footer sidebar
    - [x] P1.3.5 `meta theme-color` ikut theme

## P2. Komponen dasar (slicing)

- [x] P2.1 Aksi dan input
    - [x] P2.1.1 Button (primary, secondary), IconButton 44×44
    - [x] P2.1.2 TextInput, PillGroup, Toggle
- [x] P2.2 Tampilan
    - [x] P2.2.1 Card, SoftTile, SectionHeading, ListRow
    - [x] P2.2.2 ProgressBar, BigPrompt, CharGrid
    - [x] P2.2.3 AnswerButton, CategoryCard
- [x] P2.3 State
    - [x] P2.3.1 EmptyState, LoadingRows, ErrorState
- [x] P2.4 Ikon
    - [x] P2.4.1 Salin path SVG dari desain (22px, stroke 2)
- [x] P2.5 Halaman `/dev/components` (hanya mode dev) berisi semua varian, light dan dark

## P3. Router

- [x] P3.1 Pakai `@japanize/router`
    - [x] P3.1.1 `createBrowserRouter(buildRoutes({ views, Layout, ErrorView }))`
    - [x] P3.1.2 `views: Record<RouteId, ComponentType>` dengan placeholder untuk semua route
    - [x] P3.1.3 `ErrorView` dan fallback path tak dikenal ke dashboard
- [x] P3.2 Perilaku sesi
    - [x] P3.2.1 `SESSION_ROUTES` tidak dibuka ulang lewat history (tombol back browser)
    - [x] P3.2.2 Konfirmasi saat keluar di tengah sesi
    - [x] P3.2.3 Sambungkan `learnGuard`
- [x] P3.3 Parameter
    - [x] P3.3.1 `ParamsOf` / `encodeParams` untuk `lesson`, `patternId`, `count`, `direction`
    - [x] P3.3.2 Test: refresh di halaman berparameter tetap benar

## P4. Shell dan navigasi mobile

- [x] P4.1 Sumber menu tunggal `app/navigation.ts`
    - [x] P4.1.1 Item: `id: RouteId`, label, ikon, grup, posisi bottom nav
    - [x] P4.1.2 Dipakai bottom nav, drawer, dan sidebar desktop
- [x] P4.2 Layout
    - [x] P4.2.1 `AppLayout` (header, main scroll, bottom nav), tinggi `100dvh`
    - [x] P4.2.2 `FocusLayout` untuk `SESSION_ROUTES`, `kanaquiz`, hasil quiz
- [x] P4.3 Header
    - [x] P4.3.1 Varian dashboard (menu, logo, search)
    - [x] P4.3.2 Varian halaman (back, judul, menu)
- [x] P4.4 BottomNav
    - [x] P4.4.1 Home, Words, Quiz (tombol tengah), Review, Stats
    - [x] P4.4.2 State aktif, titik review, safe-area (titik menunggu data jatuh tempo dari P10: prop `reviewDue`)

## P5. Fondasi sidebar (Inset, Floating, Fixed)

"Fixed" = `variant="sidebar"` di shadcn.

- [x] P5.1 Pasang shadcn Sidebar
    - [x] P5.1.1 Ikuti docs v3 (https://v3.shadcn.com/docs/components/sidebar), bukan docs Tailwind v4
    - [x] P5.1.2 Cek hasil generate tidak memakai sintaks v4
- [x] P5.2 `AppSidebar`
    - [x] P5.2.1 `SidebarProvider` + `SidebarInset` membungkus `AppLayout`
    - [x] P5.2.2 Menu dari `app/navigation.ts`, grup Study, Characters, Progress, More
    - [x] P5.2.3 Mobile: drawer kiri 300px sesuai artboard `Sidebar`
    - [x] P5.2.4 ≥ 768px: sidebar tampil, bottom nav disembunyikan
- [x] P5.3 Mode sidebar
    - [x] P5.3.1 `useSidebarVariant()`: `inset` | `floating` | `sidebar`, default `sidebar`, disimpan lokal
    - [x] P5.3.2 Pilihan di Settings (hanya tampil di ≥ 768px)
    - [x] P5.3.3 `collapsible="offcanvas"` dulu; mode ikon menyusul setelah ada desain
- [x] P5.4 Verifikasi
    - [x] P5.4.1 Test ketiga varian: ganti mode tidak me-reset halaman
    - [x] P5.4.2 Fokus keyboard, Esc, Ctrl/Cmd+B

## P6. Data layer

- [x] P6.1 Interface repository
    - [x] P6.1.1 Vocabulary, settings, stats
    - [x] P6.1.2 Grammar, unit progress
- [x] P6.2 Implementasi IndexedDB (`idb`)
    - [x] P6.2.1 Skema sejajar `packages/database/src/schema` dan versi migrasi
    - [x] P6.2.2 Seed dari `data/` (`kosakata.csv`, `grammar.json`, `lesson.json`)
    - [x] P6.2.3 Test dengan `fake-indexeddb`

## P7. Fitur Dashboard (`Main`)

- [x] P7.1 Putuskan: kartu lesson dari data repo, gaya kartu desain (default ui-plan bagian 12). Pill level: N5 aktif, N4/N3 menunggu data; `Zero` tidak dipakai
- [x] P7.2 Slicing
    - [x] P7.2.1 Hero, kartu pilihan
    - [x] P7.2.2 Level, panjang sesi, toggle, tombol mulai
- [x] P7.3 Data: mulai quiz membawa pilihan ke `/quiz`

## P8. Fitur Quiz (`Quiz`, `Hasil`)

- [x] P8.1 Sesi pilihan ganda
    - [x] P8.1.1 Progress, prompt, AnswerButton
    - [x] P8.1.2 Feedback benar/salah, lanjut, keluar
    - [x] P8.1.3 Logika dari `useQuiz` / `@japanize/core`
- [x] P8.2 Hasil
    - [x] P8.2.1 Skor dan daftar salah
    - [x] P8.2.2 Latih ulang yang salah
- [x] P8.3 Mode ketik dan flashcard
    - [x] P8.3.1 Desain (usulan di `docs/design-p8-p9.md`, menunggu export desain)
    - [x] P8.3.2 Hint, skip, cek `isComposing` pada Enter
- [x] P8.4 Audio dengan suara `ja-JP`, sembunyikan jika tidak ada

## P9. Fitur Words dan Search

- [x] P9.1 Words
    - [x] P9.1.1 Daftar, filter, pill lesson
    - [x] P9.1.2 Tambah, edit, hapus kata buatan sendiri (desain: `docs/design-p8-p9.md`)
- [x] P9.2 Search
    - [x] P9.2.1 Input, filter tipe, hasil realtime (Fuse, seperti CLI)

## P10. Fitur Review dan Progress

- [x] P10.1 Review
    - [x] P10.1.1 Jumlah jatuh tempo dari `srs`, daftar
    - [x] P10.1.2 Mulai sesi review
- [x] P10.2 Stats (`Statistik`)
    - [x] P10.2.1 Tile angka, item lemah
- [x] P10.3 Weak dan History
    - [x] P10.3.1 Daftar dan latih ulang
    - [x] P10.3.2 Empty state

## P11. Fitur Grammar

- [x] P11.1 Hub dan Patterns
    - [x] P11.1.1 `grammar` (usulan desain, CLI masih placeholder)
    - [x] P11.1.2 `patterns` dengan pencarian
- [x] P11.2 Latihan
    - [x] P11.2.1 `build` (`Susun`): pilih, undo, clear, hint, submit
    - [x] P11.2.2 `translate`: dua arah, skip
    - [x] P11.2.3 `pola`: ketik kalimat, aman untuk IME
- [x] P11.3 `gstats`
    - [x] P11.3.1 Akurasi per pola, kesalahan terakhir

## P12. Fitur Karakter

- [x] P12.1 `kana`
    - [x] P12.1.1 Hiragana/katakana, dakuon, handakuon, youon
- [x] P12.2 `kanaquiz`
    - [x] P12.2.1 Sesi dan ringkasan
- [x] P12.3 `kanji` (usulan)
    - [x] P12.3.1 Sumber data: `data/kanji.json` (turunan KANJIDIC2 + level JLPT, lihat `data/README.md`)
    - [x] P12.3.2 Grid dan filter level

## P13. Fitur Learn dan Sentences

- [x] P13.1 `learn`
    - [x] P13.1.1 Langkah terpandu memakai `@japanize/onboarding`
- [x] P13.2 `sentences` (usulan)
    - [x] P13.2.1 Daftar contoh dari `@japanize/sentences`
    - [x] P13.2.2 Mulai latihan

## P14. Settings dan Help

- [x] P14.1 Settings
    - [x] P14.1.1 Arah, mode, lesson, jumlah soal, jumlah pilihan
    - [x] P14.1.2 Toggle: shuffle, typo, hints, strict, timer, sound, audio, hide romaji
    - [x] P14.1.3 Theme dan mode sidebar
    - [x] P14.1.4 Import deck, export progress
- [x] P14.2 Help
    - [x] P14.2.1 Konten khusus web (tanpa perintah CLI)

## P15. Penyelesaian

- [x] P15.1 PWA
    - [x] P15.1.1 Manifest, ikon, service worker
    - [x] P15.1.2 Uji offline setelah load pertama
- [x] P15.2 Aksesibilitas
    - [x] P15.2.1 Kontras `--text-muted` (3,9:1 di `--bg`)
    - [x] P15.2.2 Target sentuh 44px untuk pill dan toggle
- [x] P15.3 Performa
    - [x] P15.3.1 Lazy load per fitur, subset font Jepang

## P16. Desktop

- [ ] P16.1 Desain layout desktop
    - [ ] P16.1.1 Tiga mode sidebar
    - [ ] P16.1.2 Grid konten per halaman
- [ ] P16.2 Slicing desktop
    - [ ] P16.2.1 Visual regression untuk ketiga mode

## P17. Listening

- [ ] P17.1 Change audio source from user upload to downloadable audio
  - [ ] P17.1.1 Remove file picker (`ListeningPicker`) - user no longer uploads audio
  - [ ] P17.1.2 Add audio download options UI
    - [ ] P17.1.2.1 Download mode selection: bulk (all at once), on-demand (per track), incremental (download as needed)
    - [ ] P17.1.2.2 Download progress indicator
    - [ ] P17.1.2.3 Show download status per track (downloaded, not downloaded, downloading, failed)
  - [ ] P17.1.3 Bundle listening catalog metadata (manifest, transcripts)
    - [ ] P17.1.3.1 Include `listening.json` manifest in web build (similar to CLI)
    - [ ] P17.1.3.2 Include transcript files in web build
    - [ ] P17.1.3.3 Verify catalog loads correctly without user files
- [ ] P17.2 Audio download service
  - [ ] P17.2.1 Implement download API endpoint or CDN URL for audio files
    - [ ] P17.2.1.1 Determine audio file hosting strategy (CDN, static assets, or dynamic endpoint)
    - [ ] P17.2.1.2 Define audio file URL pattern matching CLI naming convention
  - [ ] P17.2.2 Create `downloadAudioService` module
    - [ ] P17.2.2.1 Download single track with progress tracking
    - [ ] P17.2.2.2 Download multiple tracks (bulk mode) with queue
    - [ ] P17.2.2.3 Cancel download functionality
    - [ ] P17.2.2.4 Retry failed downloads
    - [ ] P17.2.2.5 Check download status (already in IndexedDB)
  - [ ] P17.2.3 Store downloaded audio in IndexedDB
    - [ ] P17.2.3.1 Reuse existing `listeningStore.ts` schema
    - [ ] P17.2.3.2 Add metadata: download date, file size, download status
    - [ ] P17.2.3.3 Implement cleanup for failed/incomplete downloads
- [ ] P17.3 UI for download management
  - [ ] P17.3.1 Replace `ListeningPicker` with `ListeningDownloadManager`
    - [ ] P17.3.1.1 Show total tracks, downloaded count, total size
    - [ ] P17.3.1.2 Download mode selector (radio buttons or toggle)
    - [ ] P17.3.1.3 "Download All" button for bulk mode
    - [ ] P17.3.1.4 Per-track download button for on-demand mode
  - [ ] P17.3.2 Update `ListeningTracks` to show download status
    - [ ] P17.3.2.1 Visual indicator for downloaded tracks (checkmark, color, or icon)
    - [ ] P17.3.2.2 Download button/icon for not-downloaded tracks (on-demand mode)
    - [ ] P17.3.2.3 Progress bar for currently downloading tracks
  - [ ] P17.3.3 Add settings for listening audio
    - [ ] P17.3.3.1 Download mode preference (bulk/on-demand/incremental)
    - [ ] P17.3.3.2 Auto-download on play (incremental mode)
    - [ ] P17.3.3.3 Storage usage indicator (IndexedDB quota)
- [ ] P17.4 Integration with existing listening flow
  - [ ] P17.4.1 Update `Listening.tsx` to work with downloaded audio
    - [ ] P17.4.1.1 Load catalog from bundled metadata instead of user files
    - [ ] P17.4.1.2 Check if track is downloaded before playback
    - [ ] P17.4.1.3 Auto-download if not downloaded (incremental mode)
    - [ ] P17.4.1.4 Show error message if download fails
  - [ ] P17.4.2 Update `listeningFiles.ts` and `listeningStore.ts`
    - [ ] P17.4.2.1 Remove `readListeningFiles` (no longer reads user files)
    - [ ] P17.4.2.2 Add `getDownloadedAudio` to retrieve from IndexedDB
    - [ ] P17.4.2.3 Add `trackDownloadStatus` to check if track is downloaded
  - [ ] P17.4.3 Remove file picker related code
    - [ ] P17.4.3.1 Remove `pick` function in `Listening.tsx`
    - [ ] P17.4.3.2 Remove `remove` function (or repurpose for "delete downloaded audio")
    - [ ] P17.4.3.3 Clean up `forgetListeningFiles` if no longer needed
- [ ] P17.5 Testing
  - [ ] P17.5.1 Test bulk download mode
    - [ ] P17.5.1.1 Download all tracks successfully
    - [ ] P17.5.1.2 Cancel bulk download mid-way
    - [ ] P17.5.1.3 Handle network errors during bulk download
  - [ ] P17.5.2 Test on-demand download mode
    - [ ] P17.5.2.1 Download individual track when clicked
    - [ ] P17.5.2.2 Play immediately after download completes
    - [ ] P17.5.2.3 Handle download failure for single track
  - [ ] P17.5.3 Test incremental download mode
    - [ ] P17.5.3.1 Auto-download when playing not-downloaded track
    - [ ] P17.5.3.2 Show loading state during download
    - [ ] P17.5.3.3 Cache downloaded tracks for future plays
  - [ ] P17.5.4 Test IndexedDB persistence
    - [ ] P17.5.4.1 Reload page after downloads - tracks remain downloaded
    - [ ] P17.5.4.2 Clear app data - tracks are cleared
    - [ ] P17.5.4.3 Handle quota exceeded scenario
- [ ] P17.6 Documentation
  - [ ] P17.6.1 Update README with new audio source approach
  - [ ] P17.6.2 Document download modes and user choices
  - [ ] P17.6.3 Document storage requirements (approximate size for all tracks)

## Issue

- [ ] di route /pola?lesson=1&count=6&session=1798645881400 ada pola yang aneh dan tidak makesense, for example on UI is like this
    kesamaan
    [subjek] も [informasi] です
    subjek = anda · informasi = lobi, ruang tunggu
    あなた も うけつけ いきます (input user)
    Not quite.
    Answer: あなたもロビーです => this is no makesense

- [ ] check apakah di grammar ini ada kosakata yang tidak ada di kosakata.csv, for example tadi saya menemukan kata "dompet"