# Onboarding Japanize — Rencana UI/UX CLI & Paket `@japanize/onboarding`

> **Status:** planning only (konsep UI/UX + kontrak paket). Belum ada implementasi. Lesson, grammar, dan sentences masih berkembang, jadi onboarding dirancang **tidak bergantung pada isi konten**, hanya pada kontrak (port) yang bisa dipenuhi konten yang sudah ada maupun yang baru.

## 1. Ringkasan

Pengguna baru saat ini mendarat di dashboard yang hanya menampilkan status deck dan hint command. Tidak ada jawaban untuk “mulai dari mana?”. Onboarding menambahkan:

1. **Pengantar singkat** saat pertama kali membuka aplikasi.
2. **Peta belajar (Journey)** berurutan: Lesson 1, 2, 3 … · Grammar 1, 2, 3 … · Sentences 1, 2, 3 …
3. **Kartu “Langkah berikutnya”** di dashboard dan command `/learn` yang langsung memulai quiz yang tepat.
4. **Paket mandiri `@japanize/onboarding`** yang membungkus lesson, grammar, sentences. Paket ini murni logika (tanpa Ink, tanpa SQLite, tanpa filesystem), sehingga bisa dipakai CLI sekarang dan web nanti.

## 2. Kondisi repo saat ini

| Area        | Fakta dari repo                                                                                                                  | Dampak ke onboarding                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Struktur    | Monorepo pnpm: `apps/cli` (Ink), `packages/{core,database,shared,hooks,sentences}`; package dikonsumsi sebagai source TS         | Paket baru mengikuti pola `packages/sentences` (zero dependency, `main: src/index.ts`) |
| Lesson      | `kosakata.csv`, kolom `lesson`; quiz lewat `/quiz [pelajaran]` (`1`, `1,3`, `2-4`)                                               | Lesson N → `/quiz N`. Data sample baru berisi lesson 1 (40 kata)                       |
| Grammar     | `GrammarPattern` ber-id slug (`n-wa-n-desu`, `ka-question`, …), 15 pola N5, **tanpa nomor urut**; latihan `/build`, `/translate` | Perlu **penomoran unit** (lihat 6.3)                                                   |
| Sentences   | `lesson.json` (pola numerik, ada field `lesson`), engine `@japanize/sentences`; latihan `/kalimat [id-pola]`                     | Sentences N → pola dengan `lesson: N`. Sample: 6 pola di lesson 1                      |
| Progres     | SQLite `~/.japanize/japanize.db`, schema v3; `quiz_sessions`, `word_stats`, `grammar_stats`, `settings`                          | Butuh tabel progres unit (schema v4)                                                   |
| UI          | Design system di `docs/ui/cli-ui-design-systems.md`; `PALETTE` di `lib/theme.ts`                                                 | Mockup memakai token yang sama                                                         |
| Mode statis | `japanize run <perintah> --json` untuk AI agent/CI                                                                               | Onboarding wajib punya padanan statis                                                  |

## 3. Konsep inti

| Istilah     | Arti                                                                                                                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Track**   | Jalur konten: `lesson`, `grammar`, `sentences`. Bisa ditambah (`kanji`, dll) tanpa mengubah engine                                                                |
| **Unit**    | Satu nomor dalam track, ditulis `lesson:1`, `grammar:3`, `sentences:2`                                                                                            |
| **Step**    | Satu unit yang dikerjakan lewat satu sesi latihan                                                                                                                 |
| **Journey** | Daftar step berurutan hasil gabungan semua track menurut strategi jalur                                                                                           |
| **Launch**  | Perintah palette yang dijalankan untuk sebuah step, mis. `/quiz 1 -m type -n 10`. Onboarding **tidak** menjalankan quiz sendiri, ia hanya memilih dan meluncurkan |

**Strategi jalur (`PathStrategy`)**

- `interleaved` (default usulan): Unit N = Lesson N → Grammar N → Sentences N, lalu Unit N+1. Kosakata dan pola yang baru dipelajari langsung dipakai di kalimat.
- `by-track`: semua Lesson dulu, lalu semua Grammar, lalu semua Sentences (persis tiga daftar urut).

Unit yang belum siap (`ready: false`, konten belum matang) **tampil** di peta sebagai “segera hadir” tetapi **dilewati** oleh rekomendasi.

## 4. Alur UX

```text
 first run                         sesi berikutnya
 ─────────                         ───────────────
 Welcome ─► Cek data ─► Pilih awal     Dashboard (kartu "Berikutnya")
                          │                │  Enter / /learn        /path
                          ▼                ▼                          ▼
                        Peta  ◄──────── Briefing ──► Quiz ──► Hasil ──► Peta
                          ▲                │  (sesi existing)   │
                          └── Esc ─────────┘          lulus ─► unit berikutnya
                                                     belum ─► ulangi / mode lebih ringan
```

| State         | Tujuan                                                             | Keluar                      |
| ------------- | ------------------------------------------------------------------ | --------------------------- |
| `welcome`     | Jelaskan 3 jalur, tampilkan data terdeteksi                        | Enter                       |
| `dataCheck`   | Pastikan ada konten; bila kosong tampilkan panduan `JAPANIZE_DATA` | otomatis                    |
| `startChoice` | “Mulai dari awal” atau “Sudah pernah belajar” (pilih titik mulai)  | pilih                       |
| `roadmap`     | Peta seluruh unit + status                                         | pilih unit / Esc            |
| `briefing`    | Isi unit, mode, target lulus, tips tombol                          | Mulai / Ubah mode / Kembali |
| `running`     | Sesi quiz/grammar/kalimat existing                                 | selesai / `/stop`           |
| `result`      | Lulus atau belum, kata lemah, langkah berikutnya                   | Lanjut / Ulangi / Peta      |
| `completed`   | Semua unit yang siap sudah lulus                                   | Peta / ulang                |

Prinsip UX: satu aksi utama per layar (Enter), pilihan via ↑↓, `Esc` selalu kembali satu level, palette `/` tetap bisa dibuka di mana saja.

## 5. Contoh UI terminal

Lebar acuan 72 kolom. Karakter Jepang lebar ganda, sehingga mockup tidak memakai border kanan (hindari salah rata). Warna mengikuti design system: `primary` untuk judul dan kursor, `gold` untuk command, `lavender` untuk teks Jepang, `ok` untuk ✓, `warn` untuk peringatan, `muted` untuk keterangan.

### 5.1 Welcome (first run)

```text
japanize 言葉                                            Selamat datang
────────────────────────────────────────────────────────────────────────
  Belajar bahasa Jepang lewat quiz, langkah demi langkah.

  Kamu akan melewati 3 jalur, selalu berurutan:
    1  Lesson      kosakata per pelajaran       (ketik / pilihan / flash)
    2  Grammar     pola tata bahasa             (susun & terjemahkan)
    3  Sentences   latihan kalimat dari pola    (ketik kalimat)

  Data terdeteksi   data/sample
                    1 lesson · 15 grammar · 1 sentences

  ❯ Mulai dari awal                       disarankan
    Saya sudah pernah belajar             pilih titik mulai
    Lewati pengantar

  ↑↓ pilih    Enter lanjut    Esc lewati
```

### 5.2 Dashboard dengan kartu “Langkah berikutnya”

```text
Deck termuat dari data/sample · 1 pelajaran, 40 kata

▎ Langkah berikutnya
▎ ▶ Lesson 1 · Kosakata
▎   40 kata · ±8 menit · lulus bila akurasi ≥ 80%
▎
▎   Enter  mulai        /path  peta belajar

Progres   Lesson     0/1   ░░░░░░░░░░
          Grammar    0/15  ░░░░░░░░░░
          Sentences  0/1   ░░░░░░░░░░

Tekan "/" untuk command palette, "?" untuk /help.
```

### 5.3 Peta belajar (`/path`), mode `interleaved`

```text
Peta Belajar                          mode: berurutan per unit   v ganti
────────────────────────────────────────────────────────────────────────
 Unit 1
   ✓ Lesson 1      Kosakata                92%   2 percobaan
   ▶ Grammar 1     N1 は N2 です            —     berikutnya
   ○ Sentences 1   Kalimat dari 6 pola     —
 Unit 2
   · Lesson 2      segera hadir (data belum tersedia)
   ○ Grammar 2     N1 は N2 じゃありません   —     disarankan setelah Grammar 1
   · Sentences 2   segera hadir
 Unit 3
   ○ Grammar 3     か (pertanyaan)           —     disarankan setelah Grammar 2
   …

 ✓ lulus   ▶ berikutnya   ○ tersedia   · belum tersedia
 ↑↓ pilih    Enter mulai    v ganti mode    Esc kembali
```

Mode `by-track` (setelah menekan `v`): tiga blok `Lesson`, `Grammar`, `Sentences`, masing-masing berisi unit 1, 2, 3 … dengan ikon status yang sama.

### 5.4 Briefing

```text
Lesson 1 · Kosakata                                        Unit 1 · 1/3
────────────────────────────────────────────────────────────────────────
  Isi         40 kata (わたし, あなた, あのひと, …)
  Mode        ketik jawaban · arah id → ja
  Target      lulus bila akurasi ≥ 80% dari 10 soal
  Estimasi    ±8 menit

  Tips   jawaban Jepang boleh romaji · ? hint · /skip lewati · /stop selesai

  ❯ Mulai                       setara  /quiz 1 -m type -n 10
    Ubah mode                   ketik / pilihan ganda / flashcard
    Kembali ke peta
```

### 5.5 Hasil: lulus

```text
Lesson 1 selesai ✓                                              LULUS
────────────────────────────────────────────────────────────────────────
  Skor 9/10 · akurasi 90% · streak terbaik 6

  Perlu diulang   あのかた  (orang itu, sopan)

  Berikutnya      ▶ Grammar 1 · N1 は N2 です

  ❯ Lanjut ke Grammar 1
    Ulangi kata yang salah          /retry
    Kembali ke peta
```

### 5.6 Hasil: belum lulus

```text
Lesson 1 · percobaan 1                                     BELUM LULUS
────────────────────────────────────────────────────────────────────────
  Skor 7/10 · akurasi 70% · target ≥ 80%

  Kata lemah   わたし · あなた · あのひと

  ❯ Ulangi kata yang salah          /retry
    Coba mode pilihan ganda         lebih ringan
    Lanjut tanpa lulus              tidak disarankan
    Kembali ke peta
```

Setelah 2 percobaan gagal berturut-turut, opsi “mode pilihan ganda” naik ke posisi teratas.

### 5.7 Konten kosong

```text
Peta Belajar
────────────────────────────────────────────────────────────────────────
  ⚠ Belum ada konten.
    Set env JAPANIZE_DATA ke folder berisi kosakata.csv, atau jalankan
    /data <folder>.  Contoh bawaan: data/sample

  Esc kembali
```

### 5.8 Padanan mode statis (AI agent / CI)

```text
$ japanize run learn --json --fresh
{
  "next":     { "unit": "lesson:1", "launch": "/quiz 1 -m type -n 10", "reason": "first-unfinished" },
  "progress": { "lesson": "0/1", "grammar": "0/15", "sentences": "0/1" },
  "strategy": "interleaved"
}
```

## 6. Paket abstrak `@japanize/onboarding`

### 6.1 Struktur dan aturan dependensi

```text
packages/onboarding/
  package.json            name: @japanize/onboarding, private, type: module
  README.md
  src/
    index.ts              public API
    model/                Track, Unit, Step, Progress (tipe)
    ports/                TrackProvider, ProgressStore, Clock
    journey/              buildJourney(providers, strategy)
    policy/               completion, gating, recommend
    flow/                 state machine (welcome → … → completed)
    view/                 view-model polos per layar (tanpa JSX)
  test/
```

Aturan:

- Zero runtime dependency, tanpa `fs`, tanpa `better-sqlite3`, tanpa Ink/React (sama seperti `@japanize/sentences`).
- Tidak meng-import `@japanize/core`, `@japanize/database`, maupun `@japanize/sentences`. Semua konten masuk lewat **port**.
- Hanya satu arah: `apps/cli` → `@japanize/onboarding`. Sebaliknya tidak boleh.
- Render (Ink, teks statis, kelak React DOM) membaca **view-model**, bukan state internal.

### 6.2 Kontrak (sketsa, bukan implementasi)

```ts
// Open union: new tracks can be added without touching the engine.
type TrackId = 'lesson' | 'grammar' | 'sentences' | (string & {});

interface UnitRef {
  track: TrackId;
  number: number; // 1-based, as shown to the user ("Lesson 1")
}

interface UnitInfo {
  ref: UnitRef;
  title: string;
  itemCount: number;
  ready: boolean;            // false => shown as "coming soon", skipped by recommend()
  estMinutes?: number;
  requires?: UnitRef[];      // optional prerequisites beyond default ordering
}

interface LaunchSpec {
  command: string;           // palette-equivalent, e.g. "/quiz 1 -m type -n 10"
  modes?: string[];          // alternatives the user may switch to in briefing
}

/** One per content track. Implemented in apps/cli (adapters), not in this package. */
interface TrackProvider {
  id: TrackId;
  label: string;
  listUnits(): UnitInfo[];
  launch(ref: UnitRef, opts?: { mode?: string }): LaunchSpec;
}

interface UnitResult {
  ref: UnitRef;
  total: number;
  correct: number;
  at: string;                // ISO timestamp
}

type UnitStatus = 'passed' | 'in-progress' | 'available' | 'unavailable';

interface UnitProgress {
  ref: UnitRef;
  status: UnitStatus;
  attempts: number;
  bestAccuracy: number;      // 0..1
  lastAt?: string;
}

interface ProgressStore {
  get(ref: UnitRef): UnitProgress | undefined;
  save(progress: UnitProgress): void;
  all(): UnitProgress[];
  flag(key: string): string | undefined;           // "seen", "strategy", ...
  setFlag(key: string, value: string): void;
  reset(): void;
}

interface OnboardingPolicy {
  strategy: 'interleaved' | 'by-track';
  gating: 'soft' | 'hard';
  passAccuracy: number;                              // default 0.8
  minQuestions: Partial<Record<TrackId, number>>;    // default lesson 10, grammar 5, sentences 10
  failuresBeforeEasierMode: number;                  // default 2
}

/** The only object the UI talks to. */
interface OnboardingEngine {
  journey(): Step[];                                 // ordered, with status
  next(): Step | null;                               // first ready, unfinished step
  briefing(ref: UnitRef): BriefingView;
  recordResult(result: UnitResult): ResultView;      // applies policy, persists via ProgressStore
  welcome(): WelcomeView;
  state(): FlowState;
  dispatch(event: FlowEvent): FlowState;             // enter, back, choose, skip, reset
}

declare function createOnboarding(deps: {
  providers: TrackProvider[];
  store: ProgressStore;
  policy?: Partial<OnboardingPolicy>;
  now?: () => Date;                                   // injectable for tests and --now
}): OnboardingEngine;
```

### 6.3 Adapter di `apps/cli`

Adapter tinggal di `apps/cli/src/onboarding/` dan satu-satunya tempat yang mengenal `core`, `database`, `sentences`.

| Track       | Sumber daftar unit                    | Launch                                         | Hasil dipetakan dari                     | Gap yang perlu ditangani                                                                                                                  |
| ----------- | ------------------------------------- | ---------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `lesson`    | `lessons` / kolom `lesson` di `cards` | `/quiz N -m <mode> -n <jumlah>`                | ringkasan `quiz_sessions`                | tidak ada                                                                                                                                 |
| `grammar`   | pola grammar (`GrammarPattern`)       | `/build <id-pola> <jumlah>`, lalu `/translate` | `grammar_stats` / `recordGrammarAttempt` | tidak ada (1 pola = 1 unit); `/build` menerima satu `id-pola`                                                                             |
| `sentences` | `lesson.json`, filter field `lesson`  | `/kalimat <id-pola> <jumlah>`                  | hasil sesi `/kalimat`                    | `/kalimat` menerima id pola, perlu flag filter lesson, diputuskan dibuat (usulan: -l N seperti /quiz) (engine sudah punya `lessonFilter`) |

**Penomoran unit grammar (diputuskan: default 1 pola = 1 unit):**

- Default: Grammar N = pola ke-N menurut urutan seed (15 unit, tanpa mengarang pengelompokan).
- Override opsional lewat manifest kurikulum (`curriculum.json`) bila nanti ingin mengelompokkan, misalnya `{ "grammar": { "1": ["n-wa-n-desu", "n-dewa-arimasen"] } }`.
- Manifest hanya mengatur nomor dan urutan, tidak menyimpan isi pola.

### 6.4 Persistensi

Port `ProgressStore` dipenuhi adapter SQLite di `packages/database` (schema **v4**, migrasi otomatis seperti v1→v3):

| Tabel / key                       | Isi                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `unit_progress`                   | `track`, `number`, `status`, `attempts`, `best_accuracy`, `last_at` (PK `track,number`) |
| `settings` `onboarding.seen`      | sudah melihat welcome                                                                   |
| `settings` `onboarding.strategy`  | `interleaved` atau `by-track`                                                           |
| `settings` `onboarding.startUnit` | titik mulai bila memilih “sudah pernah belajar”                                         |

Integrasi yang sudah ada: `/export` menambah `unit-progress.csv`, `/import-progress` melakukan upsert, `/backup` otomatis ikut karena satu file database.

### 6.5 Command dan keyboard

| Perintah             | Fungsi                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `/learn`             | Mulai atau lanjutkan langkah berikutnya (alias `/next`)                                             |
| `/learn <track> <N>` | Langsung ke unit tertentu, mis. `/learn grammar 2` (soft gate: beri peringatan bila belum waktunya) |
| `/path`              | Buka peta belajar                                                                                   |
| `/welcome`           | Ulangi pengantar                                                                                    |
| `/learn reset`       | Reset progres onboarding (minta konfirmasi)                                                         |

Keyboard di dashboard: `Enter` (palette tertutup) = jalankan langkah berikutnya; `p` = peta. Di peta: `↑↓`, `Enter`, `v` ganti strategi, `Esc`.

### 6.6 Mode statis

`japanize run learn [--json]`, `japanize run path [--json]`, dan `--answer`/`--auto`/`--now`/`--seed` yang sudah ada tetap berlaku. `learn` tanpa `--auto` bersifat **preview** (hanya menampilkan langkah berikutnya dan launch command), konsisten dengan `quiz` di `docs/static-cli.md`.

## 7. Kebijakan default

Semua nilai di bawah adalah **asumsi awal** dan bisa diubah lewat `OnboardingPolicy`.

| Kebijakan      | Default                            | Alasan                                                                             |
| -------------- | ---------------------------------- | ---------------------------------------------------------------------------------- |
| Strategi jalur | `interleaved`                      | Kosakata dan pola langsung dipakai di kalimat                                      |
| Gating         | `soft`                             | Unit berikutnya direkomendasikan, bukan dikunci; pengguna lanjutan tidak terhambat |
| Lulus          | akurasi ≥ 80%                      | Ambang umum; cukup ketat tanpa menghambat                                          |
| Minimal soal   | lesson 10, grammar 5, sentences 10 | Hasil dengan soal sedikit tidak cukup bermakna                                     |
| Gagal berulang | 2× → tawarkan mode lebih ringan    | Hindari frustrasi                                                                  |
| Estimasi waktu | soal × ±45 detik                   | Kasar, ditampilkan sebagai “±”                                                     |

## 8. Edge case

- **Konten kosong:** tampil panduan data (5.7), rekomendasi `null`.
- **Unit tidak siap:** tampil “segera hadir”, dilewati `next()`.
- **Konten berubah** (kata dihapus, unit hilang): progres unit yatim tidak dihitung, tidak dihapus.
- **Konten bertambah:** unit baru muncul sebagai `available`; status `completed` dihitung ulang.
- **Quiz dihentikan di tengah** (`/stop`): tidak dihitung percobaan lulus/gagal bila jawaban < `minQuestions`; unit tetap `in-progress`.
- **Terminal sempit (< 60 kolom):** peta jatuh ke satu kolom, kartu dashboard tanpa bar progres.
- **Tanpa warna / non-TTY:** ikon ASCII (`[x] [>] [ ] [-]`) dan mode statis.
- **Aksesibilitas:** status selalu dibawa oleh ikon **dan** kata, tidak hanya warna.

## 9. Keputusan

| #   | Keputusan                          | Hasil                                                                                                                                                                         |
| --- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Strategi default                   | `interleaved` (Lesson N → Grammar N → Sentences N)                                                                                                                            |
| 2   | Gating                             | `soft`                                                                                                                                                                        |
| 3   | Ambang lulus 80% dan minimal soal  | Sesuai, default dipakai                                                                                                                                                       |
| 4   | Penomoran Grammar                  | Default: 1 pola = 1 unit menurut urutan seed; manifest tetap opsional                                                                                                         |
| 5   | Titik mulai “sudah pernah belajar” | Dipilih manual, tanpa placement test                                                                                                                                          |
| 6   | Adapter dan flag filter            | Adapter provider dibuat di `apps/cli`; `/kalimat` mendapat flag filter lesson (usulan `-l N`, selaras dengan `/quiz`). `/build` tidak perlu multi-pola karena 1 pola = 1 unit |