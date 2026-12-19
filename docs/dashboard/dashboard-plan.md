# Dashboard Japanize — Rencana UI/UX CLI & Paket `@japanize/dashboard`

> **Status:** planning only (konsep UI/UX + kontrak paket). Belum ada implementasi. Dashboard dirancang sebagai paket **read-only dan independen**: ia hanya membaca data lewat port dan menghasilkan view-model. Ia tidak menulis data, tidak menjalankan quiz, dan tidak bergantung pada isi konten (lesson, grammar, sentences, kanji) yang masih berkembang.

## 1. Ringkasan

Saat ini statistik tersebar di beberapa layar (`/stats`, `/gstats`, `/history`, `/weak`, `/due`) dan Home hanya menampilkan status deck. Dashboard menyatukannya menjadi **satu layar laporan bertab** berdasarkan rancangan awal pengguna:

1. **Overview**: kartu profil, 5 angka utama, heatmap aktivitas 12 bulan, quiz insights, deck terpopuler.
2. **Kanji · Vocabulary · Grammar · Review · History**: laporan rinci per topik, masing-masing dengan aksi lanjutan (Enter meluncurkan latihan yang relevan).
3. **Paket `@japanize/dashboard`**: logika murni (agregat, state machine tab, view-model) yang bisa dipakai CLI sekarang dan web nanti.
4. **Padanan mode statis** (`japanize run stats ... --json`) untuk AI agent dan CI.

Dashboard bersifat **independen dari `@japanize/onboarding`**. Keduanya hanya bertemu di `apps/cli` (lihat 6.8).

## 2. Rancangan awal dan pemetaan ke repo

Rancangan awal pengguna dipertahankan apa adanya. Tabel ini hanya menjawab: *dari mana angka itu dihitung* dan *apa yang belum ada di repo*.

Status: **siap** = data dan fungsi sudah ada · **turunan** = bisa dihitung dari tabel yang ada, perlu query atau agregat baru · **celah** = butuh data atau keputusan baru.

| Elemen di rancangan                           | Arti yang dipakai                                           | Sumber di repo                                                                                                               | Status                                                                                                                                                          |
| --------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header `Abya`, `@abyafunc`, `JLPT N5 Learner` | nama tampilan, handle, level                                | tabel `settings` (key baru `profile.name`, `profile.handle`); level dari `onboarding.startLevel` dibaca sebagai string biasa | celah (key belum ada)                                                                                                                                           |
| Total Cards                                   | jumlah kartu seluruh deck                                   | `cards`                                                                                                                      | siap                                                                                                                                                            |
| Accuracy                                      | (correct + close) / total jawaban, 1 desimal                | `quiz_answers`, `totals.accuracy` di `useProgress`                                                                           | siap                                                                                                                                                            |
| Longest session                               | sesi dengan waktu aktif terlama                             | `quiz_sessions.summary.seconds` (waktu aktif, bukan selisih jam, supaya pause tidak dihitung)                                | turunan                                                                                                                                                         |
| Current / Longest streak                      | hari berturut-turut dengan minimal 1 jawaban                | tanggal lokal dari `quiz_answers.answered_at`                                                                                | turunan (belum ada fungsi streak hari; `bestStreak` yang ada adalah streak jawaban dalam satu sesi)                                                             |
| Study activity (heatmap 12 bulan)             | aktivitas per hari-dalam-minggu × bulan                     | `quiz_answers.answered_at`                                                                                                   | turunan; grammar belum mencatat waktu tiap percobaan benar (lihat 6.5)                                                                                          |
| Fast recall mode                              | persen jawaban benar tanpa hint dalam ≤ 3 detik             | `quiz_answers.seconds`, `hints_used`, `verdict`                                                                              | turunan. Bukan mode quiz baru, melainkan metrik kecepatan                                                                                                       |
| Most used mode                                | mode quiz paling sering dipakai (`type`, `choice`, `flash`) | `quiz_sessions.mode`                                                                                                         | turunan. Di rancangan tertulis `Kanji · 64%`; `Kanji` adalah track, bukan mode. Mockup memakai nama mode; track terpopuler bisa ditambah sebagai baris terpisah |
| Decks explored                                | jumlah deck dengan minimal 1 jawaban                        | `cards.lesson` + `quiz_answers`                                                                                              | turunan                                                                                                                                                         |
| Most practiced decks                          | 3 deck dengan jawaban terbanyak, plus jumlah kartu          | `lessonProgress` di `@japanize/core/analytics`                                                                               | siap; nama deck belum ada (saat ini hanya nomor pelajaran, fallback `Lesson N`)                                                                                 |
| Cards due for review                          | `due_at` ≤ sekarang                                         | `word_stats.due_at`, `dueCount`                                                                                              | siap                                                                                                                                                            |
| Total sessions                                | jumlah sesi quiz                                            | `quiz_sessions`                                                                                                              | siap                                                                                                                                                            |
| Tab Kanji                                     | laporan track kanji                                         | belum ada data kanji (rute `kanji` sudah ada di router)                                                                      | celah; tab tampil “Coming soon”                                                                                                                                 |
| Tab Vocabulary                                | progres per deck, kata terlemah                             | `lessonProgress`, `weakCards`                                                                                                | siap                                                                                                                                                            |
| Tab Grammar                                   | akurasi per pola, jenis kesalahan                           | `grammar_stats`, `grammar_mistakes`                                                                                          | siap                                                                                                                                                            |
| Tab Review                                    | jumlah jatuh tempo, ramalan 7 hari                          | `word_stats.due_at`                                                                                                          | turunan; retention butuh state SRS (ease, interval, reps) yang belum disimpan di SQLite                                                                         |
| Tab History                                   | daftar sesi                                                 | `quiz_sessions` + `summary` JSON                                                                                             | siap                                                                                                                                                            |
| `g Daily`                                     | granularitas grafik aktivitas: Daily → Weekly → Monthly     | pengaturan tampilan                                                                                                          | asumsi, perlu konfirmasi (lihat 10)                                                                                                                             |
| `z dashboard`                                 | kembali ke Home                                             | router                                                                                                                       | siap                                                                                                                                                            |
| `R refresh`                                   | muat ulang snapshot                                         | port + clock                                                                                                                 | siap                                                                                                                                                            |
| `Statistics as of ...`                        | waktu snapshot dihitung                                     | `now()`                                                                                                                      | siap                                                                                                                                                            |

## 3. Konsep inti

| Istilah         | Arti                                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Report**      | Satu tab laporan: `overview`, `kanji`, `vocabulary`, `grammar`, `review`, `history`. Union terbuka, sehingga report baru (mis. `sentences`) bisa didaftarkan tanpa mengubah engine |
| **Provider**    | Pembangun satu report dari port data. Jika port wajibnya tidak ada, report berstatus `unavailable` dan tab tampil “Coming soon”                                                    |
| **Snapshot**    | Potret seluruh angka pada satu waktu (`asOf`). Dibaca sekali, tidak berubah sampai pengguna menekan `R`                                                                            |
| **Granularity** | Satuan grafik aktivitas: `daily`, `weekly`, `monthly`                                                                                                                              |
| **View-model**  | Struktur polos per layar (teks sudah diformat, tanpa JSX) yang dibaca renderer Ink, teks statis, dan kelak React DOM                                                               |
| **Launch**      | Perintah palette yang dipicu Enter dari sebuah baris laporan, mis. `/due`. Dashboard tidak menjalankannya sendiri                                                                  |

Prinsip: **satu sumber kebenaran per angka**, status tidak hanya lewat warna, dan angka yang belum bisa dihitung tampil `-` dengan alasan, tidak pernah dikarang.

## 4. Alur UX

```text
 Home ──/stats──► Overview ──Tab, 1-6──► Kanji · Vocabulary · Grammar · Review · History
                    │
                    ├─ g  granularity: daily → weekly → monthly
                    └─ R  refresh snapshot

 Enter on a row ──► launch (/quiz N · /build id · /due · session detail)
 Esc ──► back one level          z ──► Home
```

| State               | Tujuan                                                     | Keluar           |
| ------------------- | ---------------------------------------------------------- | ---------------- |
| `loading`           | Membaca port, menghitung snapshot                          | otomatis         |
| `report(<id>)`      | Menampilkan satu laporan                                   | Tab, 1-6, Esc, z |
| `unavailable(<id>)` | Tab tanpa provider siap: pesan “Coming soon”               | Tab, Esc         |
| `empty`             | Belum ada jawaban: angka nol, ajakan `/learn` atau `/quiz` | Enter, Esc       |
| `stale`             | Snapshot lebih lama dari 5 menit: label `as of` ditebalkan | `R`              |

Prinsip UX: tombol sama di semua tab (Tab/1-6 pindah, Esc kembali, `?` bantuan), palette `/` tetap bisa dibuka di mana saja, dan Enter selalu berarti “lakukan sesuatu dengan baris ini”.

## 5. Contoh UI terminal

Lebar acuan **80 kolom**. Breakpoint: ≥ 100 kolom dua kolom kartu, 80-99 layout acuan, 60-79 ringkas (tanpa heatmap), < 60 atau non-TTY teks statis. Karakter Jepang berlebar ganda, sehingga layar yang memuat teks Jepang digambar **tanpa border kanan** di dokumen ini; renderer asli memakai `string-width` untuk menghitung lebar. Warna mengikuti `PALETTE` di `lib/theme.ts`: `accent` untuk tab aktif dan judul, `ok`/`warn` untuk akurasi, `muted` untuk keterangan.

Tab aktif ditandai garis bawah **dan** warna. Level heatmap memakai empat bentuk berbeda (`□ ▫ ▪ ■`), jadi tetap terbaca tanpa warna.

### 5.1 Overview (rancangan awal, lebar 80)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Stats · JLPT N5 · @abyafunc                                                  │
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History       │
│ ──────────                                                                   │
│ g Daily                                                                      │
│                                                                              │
│   ┌──────────────────────────────────────────────────────────────────────┐   │
│   │                                 Abya                                 │   │
│   │                              @abyafunc                               │   │
│   │                           JLPT N5 Learner                            │   │
│   │                                                                      │   │
│   │    1,240      86.5%         42m           4 days        12 days      │   │
│   │ Total Cards  Accuracy Longest session Current streak Longest streak  │   │
│   │                                                                      │   │
│   │ Study activity                                                       │   │
│   │ Last 12 months                                                       │   │
│   │                                                                      │   │
│   │     Jan  Feb  Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov  Dec       │   │
│   │ Su   □    □    □    □    □    □    □    □    □    ▫    □    ▫        │   │
│   │ Mo   □    □    □    □    □    □    □    □    ▫    ▫    ▪    ▪        │   │
│   │ Tu   □    □    □    □    □    □    □    □    □    ▫    ▪    ■        │   │
│   │ We   □    □    □    □    □    □    □    □    ▫    ▪    ▫    ■        │   │
│   │ Th   □    □    □    □    □    □    □    □    ▫    ▪    ▪    ■        │   │
│   │ Fr   □    □    □    □    □    □    □    □    □    ▫    ▫    □        │   │
│   │ Sa   □    □    □    □    □    □    □    □    □    ▫    ▪    ▫        │   │
│   │                                                                      │   │
│   │ Less □ ▫ ▪ ■ More                                                    │   │
│   │                                                                      │   │
│   │ Quiz insights                       Most practiced decks             │   │
│   │ Fast recall mode               18%  1. JLPT N5 Kanji    (420 cards)  │   │
│   │ Most used mode          Type · 64%  2. Daily Verbs      (310 cards)  │   │
│   │ Decks explored                   4  3. Basic Particles  (180 cards)  │   │
│   │ Cards due for review            16                                   │   │
│   │ Total sessions                  28                                   │   │
│   │                                                                      │   │
│   │ Statistics as of Dec 17, 2026                                        │   │
│   └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│ esc back                                                                     │
│ tab/1-6 report · z dashboard · ? help · R refresh                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

Catatan: level heatmap dihitung relatif terhadap kuartil hari aktif; legenda `Less □ ▫ ▪ ■ More`. Dua bentuk tengah dibedakan dari rancangan awal (`▪ ▪`) supaya tidak bergantung warna.

### 5.2 Overview, terminal sempit (60 kolom)

```text
┌──────────────────────────────────────────────────────────┐
│ Stats · JLPT N5 · @abyafunc                              │
│ 1 Home 2 Kanji 3 Vocab 4 Gram 5 Rev 6 Hist               │
│ ──────                                                   │
│                                                          │
│ Abya · JLPT N5 Learner                                   │
│ Cards 1,240        Accuracy 86.5%                        │
│ Longest 42m        Streak 4 / 12 days                    │
│                                                          │
│ Last 12 weeks   ▁▁▂▃▂▄▅▃▆▇▅█                             │
│ Due for review 16 · Sessions 28                          │
│ Fast recall 18% · Mode Type 64%                          │
│                                                          │
│ Top decks                                                │
│ 1. JLPT N5 Kanji (420)                                   │
│ 2. Daily Verbs (310)                                     │
│ 3. Basic Particles (180)                                 │
│                                                          │
│ esc back                                                 │
│ tab report · z home · ? help · R refresh                 │
└──────────────────────────────────────────────────────────┘
```

Heatmap diganti sparkline 12 minggu; kartu dua kolom turun menjadi baris.

### 5.3 Overview, belum ada aktivitas

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Stats · JLPT N5 · @abyafunc                                                  │
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History       │
│ ──────────                                                                   │
│ g Daily                                                                      │
│                                                                              │
│   ┌──────────────────────────────────────────────────────────────────────┐   │
│   │                                 Abya                                 │   │
│   │                              @abyafunc                               │   │
│   │                           JLPT N5 Learner                            │   │
│   │                                                                      │   │
│   │      40         -            -            0 days         0 days      │   │
│   │ Total Cards  Accuracy Longest session Current streak Longest streak  │   │
│   │                                                                      │   │
│   │ Study activity                                                       │   │
│   │ Last 12 months                                                       │   │
│   │                                                                      │   │
│   │ No study activity yet.                                               │   │
│   │ Start with /learn or /quiz 1, your activity appears here.            │   │
│   │                                                                      │   │
│   │ Quiz insights                       Most practiced decks             │   │
│   │ Fast recall mode                 -                                   │   │
│   │ Most used mode                   -                                   │   │
│   │ Decks explored                   0                                   │   │
│   │ Cards due for review             0                                   │   │
│   │ Total sessions                   0                                   │   │
│   │                                                                      │   │
│   │ Statistics as of Dec 17, 2026                                        │   │
│   └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│ esc back                                                                     │
│ tab/1-6 report · z dashboard · ? help · R refresh                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 5.4 Granularity (`g`): Weekly dan Monthly

Hanya blok “Study activity” yang berganti; angka lain tetap.

```text
g Weekly
Study activity · last 12 weeks

  answers / week   ▁ ▂ ▁ ▃ ▂ ▄ ▅ ▃ ▆ ▇ ▅ █
                   W37                   W48
```

```text
g Monthly
Study activity · last 12 months

    Jan  Feb  Mar  Apr  May  Jun  Jul  Aug  Sep  Oct  Nov  Dec
     ·    ·    ·    ·    ·    ·    ·    ·    ▂    ▅    █    ▆
```

### 5.5 Vocabulary

```text
┌───────────────────────────────────────────────────────────────────────────────
│ Stats · JLPT N5 · @abyafunc
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History
│                        ────────────
│
│ 1,240 cards · 812 started · 436 mastered · 16 due
│
│ Progress per deck
│ ❯ JLPT N5 Kanji    ████████████░░░░  312/420 started · 188 mastered  88%
│   Daily Verbs      █████████████░░░  255/310 started · 150 mastered  86%
│   Basic Particles  ███████████░░░░░  120/180 started · 60 mastered  83%
│   Numbers & Dates  ██████░░░░░░░░░░  125/330 started · 38 mastered  81%
│
│ Weakest words
│   Word       Meaning             seen   acc.
│   あのかた   orang itu (sopan)      6    33%
│   たべます   makan                  9    44%
│   のみます   minum                  8    50%
│   わたし     saya                   9    56%
│   にほんご   bahasa Jepang          7    57%
│
│ ↑↓ deck · Enter /quiz <deck> · w weak words /weak
│ esc back
│ tab/1-6 report · z dashboard · ? help · R refresh
└───────────────────────────────────────────────────────────────────────────────
```

### 5.6 Grammar

```text
┌───────────────────────────────────────────────────────────────────────────────
│ Stats · JLPT N5 · @abyafunc
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History
│                                       ─────────
│
│ 9 of 15 patterns practiced · 74% accuracy · 23 mistakes logged
│
│ Pattern accuracy, weakest first
│   n-dewa-arimasen  N1 は N2 じゃありません  █████░░░░░  52%  (25 tries)
│   ka-question      か (pertanyaan)          ███████░░░  68%  (19 tries)
│   n-wa-n-desu      N1 は N2 です            █████████░  91%  (34 tries)
│
│ Mistake types
│   order       █████████ 9
│   pattern     ██████ 6
│   vocabulary  ████ 4
│   typo        ███ 3
│   skipped     █ 1
│
│ ↑↓ pattern · Enter /build <pattern>
│ esc back
│ tab/1-6 report · z dashboard · ? help · R refresh
└───────────────────────────────────────────────────────────────────────────────
```

### 5.7 Review

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Stats · JLPT N5 · @abyafunc                                                  │
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History       │
│                                                   ────────                   │
│                                                                              │
│ 16 due now · 35 due within 7 days · oldest card is 3 days late               │
│                                                                              │
│ Forecast, next 7 days                                                        │
│   Thu 17 * ████████████████ 16                                               │
│   Fri 18   █████████ 9                                                       │
│   Sat 19   ████ 4                                                            │
│   Sun 20   ██ 2                                                              │
│   Mon 21   · 0                                                               │
│   Tue 22   ███ 3                                                             │
│   Wed 23   █ 1                                                               │
│   * today                                                                    │
│                                                                              │
│ Retention rate   - not available yet (SRS state is not stored)               │
│                                                                              │
│ Enter start review (same as /due)                                            │
│ esc back                                                                     │
│ tab/1-6 report · z dashboard · ? help · R refresh                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

Widget yang datanya belum ada tampil `-` dengan alasan, tidak disembunyikan dan tidak dikarang.

### 5.8 History

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Stats · JLPT N5 · @abyafunc                                                  │
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History       │
│                                                              ─────────       │
│                                                                              │
│     #  Date          Deck             Mode    Score  Acc.  Time              │
│ ❯  28  Dec 17 20:41  Daily Verbs      type    9/10   90%   6m                │
│    27  Dec 16 19:05  JLPT N5 Kanji    choice  18/20  90%   9m                │
│    26  Dec 15 21:30  Basic Particles  type    7/10   70%   5m                │
│    25  Dec 14 20:12  JLPT N5 Kanji    flash   25/25  100%  12m               │
│    24  Nov 29 08:50  Numbers & Dates  type    8/10   80%   7m                │
│    23  Nov 27 19:44  Daily Verbs      choice  15/20  75%   8m                │
│    22  Nov 22 10:03  JLPT N5 Kanji    type    38/40  95%   42m               │
│                                                                              │
│   page 1/4                                                                   │
│                                                                              │
│ ↑↓ select · PgUp/PgDn page · Enter session detail                            │
│ esc back                                                                     │
│ tab/1-6 report · z dashboard · ? help · R refresh                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 5.9 Kanji (belum tersedia)

```text
┌───────────────────────────────────────────────────────────────────────────────
│ Stats · JLPT N5 · @abyafunc
│ 1 Overview   2 Kanji   3 Vocabulary   4 Grammar   5 Review   6 History
│              ───────
│
│ Kanji 漢字
│
│   Coming soon
│   No report is registered for the "kanji" track yet.
│   This tab turns ready by itself once a kanji provider is plugged in.
│
│ esc back
│ tab/1-6 report · z dashboard · ? help · R refresh
└───────────────────────────────────────────────────────────────────────────────
```

### 5.10 Padanan di Home (komposisi di `apps/cli`)

```text
Deck loaded from data/sample · 1 lesson, 40 words

▎ Next step
▎ ▶ Lesson 1 · Vocabulary
▎   40 words · ±8 min · pass at accuracy ≥ 80%

Today 12 answers · 92%    Streak 4 days    Due 16 (/due)    Stats (/stats)

Press "/" for the command palette, "?" for /help.
```

Baris “Today ...” berasal dari `dashboard.summary()`. Kartu “Next step” berasal dari paket onboarding, bukan dari dashboard.

### 5.11 Mode statis (AI agent / CI)

```text
$ japanize run stats overview
Stats · JLPT N5 · @abyafunc (as of 2026-12-17)
  total_cards      1240
  accuracy         86.5%
  longest_session  42m
  streak_current   4 days
  streak_longest   12 days
  fast_recall      18%
  most_used_mode   type (64%)
  decks_explored   4
  cards_due        16
  total_sessions   28
```

```text
$ japanize run stats review --json --now 2026-12-17
{
  "report": "review",
  "asOf": "2026-12-17T20:41:00+07:00",
  "dueNow": 16,
  "forecast": [ { "date": "2026-12-17", "count": 16 }, { "date": "2026-12-18", "count": 9 } ],
  "retention": { "status": "unavailable", "reason": "srs-state-not-stored" },
  "launch": "/due"
}
```

## 6. Paket abstrak `@japanize/dashboard`

### 6.1 Struktur dan aturan dependensi

```text
packages/dashboard/
  package.json            name: @japanize/dashboard, private, type: module, main: src/index.ts
  README.md
  src/
    index.ts              public API
    model/                Report, Snapshot, Stat, Period, tipe umum
    ports/                ProfileSource, ActivitySource, SessionSource, DeckSource, ReviewSource, GrammarSource, Clock
    aggregate/            streak, heatmap bucket, recall rate, forecast (fungsi murni)
    reports/              overview, vocabulary, grammar, review, history + registry ReportProvider
    flow/                 state machine tab, granularity, seleksi, refresh
    view/                 view-model per report (tanpa JSX)
    format/               angka, durasi, tanggal (locale-agnostic, label bisa diganti)
  test/
```

Aturan:

- **Zero runtime dependency**, tanpa `fs`, tanpa `better-sqlite3`, tanpa Ink/React (pola yang sama dengan `@japanize/sentences`).
- **Tidak meng-import** `@japanize/core`, `@japanize/database`, `@japanize/shared`, `@japanize/onboarding`, maupun paket lain. Semua data masuk lewat port; tipe kecil yang dibutuhkan dimiliki sendiri.
- **Read-only**: tidak ada method yang menulis. Satu-satunya state yang disimpan (granularity terakhir, tab terakhir) dikembalikan lewat event dan disimpan oleh `apps/cli`.
- Satu arah: `apps/cli` → `@japanize/dashboard`. Sebaliknya tidak boleh.
- Hitungan yang sudah ada di `@japanize/core/analytics` (`lessonProgress`, `weeklySummary`) **tidak ditulis ulang**; adapter membungkusnya menjadi port. Paket hanya memiliki agregat baru (streak, heatmap, recall, forecast).

### 6.2 Kontrak (sketsa, bukan implementasi)

```ts
// Open union: new reports (e.g. 'kanji', 'sentences') register without touching the engine.
type ReportId = 'overview' | 'vocabulary' | 'grammar' | 'review' | 'history' | (string & {});
type Granularity = 'daily' | 'weekly' | 'monthly';

interface Stat {
  id: string;
  label: string;
  value: string;                 // already formatted, "-" when unavailable
  status: 'ok' | 'unavailable';
  reason?: string;               // e.g. "srs-state-not-stored"
}

// --- Ports: small, optional, implemented in apps/cli (adapters) ---
interface ProfileSource {
  profile(): { displayName: string; handle?: string; level?: string };
}
interface DailyActivity {
  date: string;                  // local YYYY-MM-DD
  track: string;                 // 'lesson' | 'grammar' | ...
  answers: number;
  correct: number;
  seconds: number;
}
interface ActivitySource {
  activity(range: { from: string; to: string }): DailyActivity[];
  answerSpeed?(range: { from: string; to: string }): { seconds: number; correct: boolean; hints: number }[];
}
interface SessionRecord {
  id: string;
  startedAt: string;
  deckLabel: string;
  mode: string;                  // 'type' | 'choice' | 'flash'
  total: number;
  correct: number;
  activeSeconds: number;
}
interface SessionSource {
  sessions(opts: { limit: number; offset: number }): SessionRecord[];
  count(): number;
}
interface DeckStat {
  id: string;
  label: string;                 // adapter falls back to "Lesson N"
  cards: number;
  started: number;
  mastered: number;
  answers: number;
  correct: number;
}
interface DeckSource {
  decks(): DeckStat[];
  weakItems(limit: number): { label: string; hint?: string; seen: number; correct: number }[];
}
interface ReviewSource {
  dueNow(now: Date): number;
  dueByDay(from: Date, days: number): { date: string; count: number }[];
  oldestOverdueDays(now: Date): number | undefined;
  retentionRate?(): number | undefined;   // undefined => widget shows "-"
}
interface GrammarSource {
  patterns(): { id: string; title: string; seen: number; correct: number }[];
  mistakesByKind(): { kind: string; count: number }[];
}

interface DashboardSources {
  profile: ProfileSource;
  activity: ActivitySource;
  sessions?: SessionSource;
  decks?: DeckSource;
  review?: ReviewSource;
  grammar?: GrammarSource;
}

/** One per report tab. Built-ins ship with the package; 'kanji' is supplied by apps/cli later. */
interface ReportProvider {
  id: ReportId;
  label: string;
  hotkey?: string;                          // "1".."9"
  available(sources: DashboardSources): boolean;
  build(ctx: ReportContext): ReportView;
}

interface DashboardPolicy {
  activityWindowMonths: number;             // default 12
  recallSeconds: number;                    // default 3 (fast recall threshold)
  streakGraceDays: number;                  // default 0
  topDecks: number;                         // default 3
  weakItemsLimit: number;                   // default 5
  forecastDays: number;                     // default 7
  historyPageSize: number;                  // default 10
  staleAfterMinutes: number;                // default 5
}

type DashboardEvent =
  | { type: 'tab'; dir: 1 | -1 }
  | { type: 'goto'; report: ReportId }
  | { type: 'granularity' }                 // daily -> weekly -> monthly -> daily
  | { type: 'select'; delta: number }
  | { type: 'page'; delta: number }
  | { type: 'refresh' }
  | { type: 'back' }
  | { type: 'home' };

interface LaunchSpec { command: string }    // own copy; never imports onboarding

/** The only object the UI talks to. */
interface DashboardEngine {
  tabs(): { id: ReportId; label: string; hotkey?: string; status: 'ready' | 'unavailable'; active: boolean }[];
  state(): { report: ReportId; granularity: Granularity; selection: number; asOf: string; stale: boolean };
  view(): ReportView;                       // discriminated union by `kind`
  dispatch(event: DashboardEvent): void;
  activate(): LaunchSpec | null;            // Enter on the selected row
  summary(): { today: string; streak: string; due: string };   // compact strip for Home
  toJSON(report?: ReportId): unknown;       // static mode
}

declare function createDashboard(deps: {
  sources: DashboardSources;
  providers?: ReportProvider[];             // extra or overriding reports
  policy?: Partial<DashboardPolicy>;
  labels?: Partial<Record<string, string>>; // i18n: UI text is data, not hard-coded
  now?: () => Date;                         // injectable for tests and --now
  tzOffsetMinutes?: number;                 // same convention as weeklySummary
}): DashboardEngine;
```

### 6.3 View-model (contoh Overview)

```ts
interface OverviewView {
  kind: 'overview';
  profile: { name: string; handle?: string; subtitle: string };   // "JLPT N5 Learner"
  headline: Stat[];                  // Total Cards, Accuracy, Longest session, Current streak, Longest streak
  activity:
    | { granularity: 'daily'; rows: string[]; cols: string[]; levels: number[][] }  // weekday x month, 0..3
    | { granularity: 'weekly' | 'monthly'; labels: string[]; values: number[] };
  insights: Stat[];                  // Fast recall, Most used mode, Decks explored, Due, Sessions
  topDecks: { rank: number; label: string; cards: number }[];
  asOf: string;
  empty: boolean;
}
```

Renderer hanya memetakan view-model ke Ink `<Box>/<Text>` (atau string untuk mode statis). Tidak ada perhitungan di renderer.

### 6.4 Adapter di `apps/cli`

Adapter tinggal di `apps/cli/src/dashboard/` dan satu-satunya tempat yang mengenal `core`, `database`, dan `shared`.

| Port                         | Dipenuhi oleh                                                                     | Status                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `ProfileSource`              | `settingsRepository` (`profile.name`, `profile.handle`, `onboarding.startLevel`)  | key profil belum ada; usulan perintah `/set name`, `/set handle`                    |
| `ActivitySource.activity`    | `SELECT` agregat `quiz_answers` per tanggal lokal (+ grammar bila 6.5 dipilih)    | turunan                                                                             |
| `ActivitySource.answerSpeed` | `quiz_answers.seconds`, `hints_used`, `verdict`                                   | siap                                                                                |
| `SessionSource`              | `quiz_sessions` + `summary` JSON, `ORDER BY started_at DESC`                      | siap                                                                                |
| `DeckSource.decks`           | `lessonProgress(cards, statOf)` dari `@japanize/core`                             | siap; label deck dari manifest kurikulum bila ada, fallback `Lesson N`              |
| `DeckSource.weakItems`       | `progress.weakCards`                                                              | siap                                                                                |
| `ReviewSource`               | `word_stats.due_at`                                                               | `dueNow` dan `dueByDay` siap; `retentionRate` tidak diisi sampai SRS state disimpan |
| `GrammarSource`              | `grammar_stats`, `grammar_mistakes` (`weakestPatternsFirst`, `summarizeMistakes`) | siap                                                                                |
| report `kanji`               | belum ada                                                                         | tab `unavailable`                                                                   |

### 6.5 Persistensi

Dashboard **tidak menulis**, tetapi data yang dibacanya perlu sedikit dukungan di `packages/database`:

| Kebutuhan                  | Usulan                                                                                                                                    | Catatan                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Query heatmap per tanggal  | index `idx_quiz_answers_at` pada `quiz_answers(answered_at)`                                                                              | murah; ikut migrasi berikutnya                   |
| Key profil                 | `settings`: `profile.name`, `profile.handle`                                                                                              | tidak butuh tabel baru                           |
| Preferensi tampilan        | `settings`: `dashboard.granularity`, `dashboard.lastReport`                                                                               | ditulis oleh `apps/cli`                          |
| Aktivitas grammar per hari | `grammar_stats` hanya menyimpan `last_seen_at`, dan `grammar_mistakes` hanya salah. Opsi: tabel log percobaan, atau cukup vocabulary dulu | **keputusan terbuka** (lihat 10)                 |
| Retention dan SRS          | kolom `ease`, `interval_days`, `reps` di `word_stats` (sudah dicatat sebagai pekerjaan tertunda di `srs/index.ts`)                        | di luar lingkup dashboard; widget `-` sampai ada |

Versi schema: onboarding memakai v4 (`unit_progress`). Migrasi dashboard, bila ada, menjadi v5 agar tidak bentrok.

### 6.6 Command dan keyboard

| Perintah                 | Fungsi                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/stats [report]`        | Buka dashboard; `report` = `overview`, `kanji`, `vocabulary`, `grammar`, `review`, `history`. Perintah `/stats` yang ada menjadi pintu masuk ini |
| `/stats --period weekly` | Buka Overview dengan granularity tertentu                                                                                                        |

| Tombol                       | Fungsi                               |
| ---------------------------- | ------------------------------------ |
| `Tab` / `Shift+Tab`, `←` `→` | Report berikutnya / sebelumnya       |
| `1`-`6`                      | Loncat ke report                     |
| `g`                          | Ganti granularity (Overview)         |
| `R`                          | Refresh snapshot                     |
| `z`                          | Kembali ke Home                      |
| `↑` `↓`, `PgUp` `PgDn`       | Pilih baris, ganti halaman (History) |
| `Enter`                      | Luncurkan aksi baris terpilih        |
| `?`, `Esc`                   | Bantuan, kembali satu level          |

Tombol `g`, `z`, `R`, angka hanya aktif saat palette tertutup dan tidak ada input teks aktif, sehingga tidak bentrok dengan `/`, `:`, dan `?` yang sudah ada. Layar *practice* di sidebar (Words, Kanji, Review) tetap ada; tab dashboard adalah laporan, dan Enter dari laporan menuju layar practice yang sama.

### 6.7 Mode statis

`japanize run stats [report] [--period daily|weekly|monthly] [--json]`, dengan `--now`, `--fresh`, `--home`, `--seed` yang sudah ada. Output teks berupa pasangan `kunci  nilai`, output JSON berasal dari `engine.toJSON()`. Hasil konsisten dengan tampilan interaktif karena keduanya membaca view-model yang sama.

### 6.8 Integrasi Home dan onboarding

```text
apps/cli
  ├─ Home screen ──► onboarding.next()      (kartu "Next step")
  │               └► dashboard.summary()    (baris "Today · Streak · Due")
  ├─ /stats ───────► dashboard.view()
  └─ adapters ─────► core · database · shared
@japanize/dashboard   ⟂   @japanize/onboarding      (tidak saling mengenal)
```

Kedua paket tidak saling meng-import. Jika onboarding kelak butuh angka dari dashboard (atau sebaliknya), jalurnya lewat adapter di `apps/cli`, bukan dependensi paket.

## 7. Definisi metrik dan kebijakan default

Semua nilai adalah **asumsi awal** dan bisa diubah lewat `DashboardPolicy`.

| Metrik               | Definisi                                                                                                            | Default                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Accuracy             | (`correct` + `close`) / total jawaban; `skipped` dihitung salah                                                     | 1 desimal. Konsisten dengan `weeklySummary` |
| Longest session      | `summary.seconds` terbesar (waktu aktif)                                                                            | ditampilkan `42m`, di bawah 1 menit `45s`   |
| Streak               | hari lokal berturut-turut dengan ≥ 1 jawaban; current dihitung mundur dari hari ini atau kemarin                    | grace 0 hari                                |
| Study activity       | jumlah jawaban per hari, dikelompokkan sesuai granularity; level 0 = tanpa aktivitas, 1-3 = kuartil dari hari aktif | jendela 12 bulan                            |
| Fast recall          | jawaban `correct` tanpa hint dengan `seconds ≤ recallSeconds` / semua jawaban                                       | 3 detik                                     |
| Most used mode       | mode dengan jumlah jawaban terbanyak / total jawaban                                                                | tampil `Type · 64%`                         |
| Decks explored       | deck dengan ≥ 1 jawaban                                                                                             |                                             |
| Most practiced decks | urut jumlah jawaban, bukan jumlah kartu; tampil jumlah kartu                                                        | 3 baris                                     |
| Mastered             | aturan `@japanize/core`: ≥ 3 kali dilihat dan akurasi ≥ 80%                                                         | dipakai lewat adapter, tidak diduplikasi    |
| Cards due            | `due_at` ≤ sekarang                                                                                                 |                                             |
| Forecast             | jumlah `due_at` per hari lokal, 7 hari termasuk hari ini                                                            |                                             |
| Zona waktu           | seperti `weeklySummary` (`getTimezoneOffset`), bukan UTC                                                            |                                             |

## 8. Edge case

- **Belum ada jawaban:** layar Overview kosong (5.3), angka `-`/0, tidak ada pembagian dengan nol.
- **Deck kosong / dihapus:** statistik yatim tidak dihitung, tidak dihapus (sejalan dengan onboarding).
- **Satu hari saja aktif:** streak 1, heatmap satu sel; tidak ada grafik kosong yang menyesatkan.
- **Timestamp di masa depan atau rusak:** diabaikan (seperti `weeklySummary`).
- **Nama deck panjang:** dipotong dengan `…` memakai lebar tampilan, bukan jumlah karakter.
- **Terminal sempit (< 80):** heatmap diganti sparkline; < 60 jadi satu kolom tanpa kartu.
- **Tanpa warna / non-TTY:** heatmap `. - + #`, bar `[####----]`, mode statis.
- **Glyph berlebar ambigu (terminal CJK):** opsi `charset: 'ascii'` pada renderer.
- **Snapshot basi:** label `as of` ditandai setelah 5 menit; data tidak dimuat ulang otomatis.
- **Data besar:** query dibatasi jendela 12 bulan, snapshot di-memo; hanya `R` yang membaca ulang.
- **Report tanpa provider siap:** tab tetap tampil dan bisa dipilih, isinya “Coming soon”.
- **Aksesibilitas:** setiap angka punya label teks; status tidak hanya warna.

## 9. Rencana implementasi (usulan)

| Tahap                        | Isi                                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| P7.1 Kontrak dan paket       | skeleton `packages/dashboard` (model, ports, tsconfig, test runner), registry `ReportProvider`     |
| P7.2 Agregat                 | streak, heatmap bucket, recall rate, forecast, format angka; tes murni dengan `now` yang diinjeksi |
| P7.3 Report                  | overview, vocabulary, grammar, review, history sebagai provider + view-model                       |
| P7.4 Flow                    | state machine tab, granularity, seleksi, refresh, `activate()`                                     |
| P7.5 Adapter dan persistensi | `apps/cli/src/dashboard/` (6.4), index `quiz_answers`, key profil di `settings`                    |
| P7.6 UI CLI                  | layar `Stats` bertab, ringkas 60 kolom, strip di Home, routing `/stats [report]`                   |
| P7.7 Mode statis dan tes     | `japanize run stats [report] --json`, tes e2e dengan `--now` dan `--fresh`                         |

## 10. Keputusan

| #   | Keputusan                               | Usulan                                                                                                      | Status   |
| --- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Granularity `g`                         | Daily (hari × bulan) → Weekly → Monthly                                                                     | approved |
| 2   | Bahasa label UI                         | Rancangan awal berbahasa Inggris, UI repo berbahasa Indonesia. Paket menerima `labels`, jadi tidak terkunci | approved |
| 3   | Aktivitas grammar di streak dan heatmap | v1 hanya vocabulary (tanpa perubahan schema); grammar menyusul dengan log percobaan                         | approved |
| 4   | Tab Kanji                               | Tetap tampil sebagai “Coming soon” (konsisten dengan onboarding)                                            | approved |
| 5   | Nilai “Most used mode”                  | Nama mode quiz (`type`/`choice`/`flash`), bukan track                                                       | approved |
| 6   | Hubungan dengan onboarding              | Independen; komposisi hanya di Home `apps/cli`                                                              | approved |
