# Panduan Data japanize

Dokumen ini menjelaskan cara **menambah dan mengubah data** (kata, pelajaran, dan pola) tanpa
merusak logika aplikasi. Aturan di sini diperiksa dengan menjalankan loader dan impor database
yang sebenarnya dari repo, bukan hanya dibaca dari kode.

Tujuannya: setiap kali data ditambah, aplikasi tetap bisa dimuat, nomor kata tetap masuk akal,
statistik tidak hilang, dan jawaban yang seharusnya benar tidak ditolak.

> **Aturan utama:** CLI membaca beberapa file dari folder data: `kosakata.csv`, `grammar.json`,
> `lesson.json`, dan `curriculum.json` (opsional). Setiap file punya fungsi berbeda.

---

## Daftar isi

- [Panduan Data japanize](#panduan-data-japanize)
  - [Daftar isi](#daftar-isi)
  - [1. Apa yang benar-benar dibaca aplikasi](#1-apa-yang-benar-benar-dibaca-aplikasi)
  - [2. Lokasi folder data](#2-lokasi-folder-data)
  - [3. Format `kosakata.csv`](#3-format-kosakatacsv)
    - [3.1 Header (wajib persis)](#31-header-wajib-persis)
    - [3.2 Arti setiap kolom](#32-arti-setiap-kolom)
    - [3.3 Aturan CSV](#33-aturan-csv)
    - [3.4 Aturan jawaban (`arti` dan `word`)](#34-aturan-jawaban-arti-dan-word)
    - [3.5 Kolom `lesson`](#35-kolom-lesson)
    - [3.6 Identitas kata dan duplikat](#36-identitas-kata-dan-duplikat)
  - [4. Cara menambah data](#4-cara-menambah-data)
    - [4.1 Menambah kata](#41-menambah-kata)
    - [4.2 Menambah pelajaran](#42-menambah-pelajaran)
    - [4.3 Urutan baris dan nomor kata](#43-urutan-baris-dan-nomor-kata)
    - [4.4 Mengubah dan menghapus kata](#44-mengubah-dan-menghapus-kata)
  - [5. Bagaimana perubahan masuk ke aplikasi](#5-bagaimana-perubahan-masuk-ke-aplikasi)
  - [6. Format opsional dan file cadangan](#6-format-opsional-dan-file-cadangan)
    - [6.1 `lesson.json` (pola kalimat)](#61-lessonjson-pola-kalimat)
    - [6.2 `curriculum.json` (opsional)](#62-curriculumjson-opsional)
    - [6.3 Rekaman pelafalan (`data/audio/`)](#63-rekaman-pelafalan-dataaudio)
    - [6.4 Format lain yang **tidak** didukung](#64-format-lain-yang-tidak-didukung)
  - [7. Pola grammar (`grammar.json`)](#7-pola-grammar-grammarjson)
  - [8. Checklist dan cara memeriksa data](#8-checklist-dan-cara-memeriksa-data)
    - [8.1 Checklist sebelum commit](#81-checklist-sebelum-commit)
    - [8.2 Pemeriksaan cepat](#82-pemeriksaan-cepat)
    - [8.3 Tes otomatis](#83-tes-otomatis)
  - [9. Masalah data yang sudah diperbaiki](#9-masalah-data-yang-sudah-diperbaiki)
  - [10. Pesan error dan penyebabnya](#10-pesan-error-dan-penyebabnya)

---

## 1. Apa yang benar-benar dibaca aplikasi

| Data              | Lokasi                          | Dibaca CLI?   | Dipakai untuk                                                            |
| ----------------- | ------------------------------- | ------------- | ------------------------------------------------------------------------ |
| Kosakata          | `<folder data>/kosakata.csv`    | **Ya**, wajib | Quiz kata, dan bank kata untuk soal kalimat                              |
| Rekaman pelafalan | `<folder data>/audio/`          | Ya, opsional  | Pelafalan kata saat jawaban                                              |
| Pola kalimat      | `<folder data>/lesson.json`     | **Ya**        | `/kalimat` (alias `/sentence`), layar Pola, unit Sentences di onboarding |
| Pola grammar      | `<folder data>/grammar.json`    | **Ya**, wajib | `/patterns`, `/build`, `/translate`, `/gstats`                           |
| Kurikulum         | `<folder data>/curriculum.json` | Ya, opsional  | Level JLPT dan urutan unit onboarding                                    |
| Progres belajar   | `~/.japanize/japanize.db`       | Ya            | Statistik, riwayat sesi; ekspor lewat `/export`                          |

Akibatnya:
- Menambah kata berarti mengedit `kosakata.csv`.
- Menambah pola grammar berarti mengedit `grammar.json`.
- Menambah pola kalimat berarti mengedit `lesson.json`.
- Menambah urutan onboarding berarti mengedit `curriculum.json`.

---

## 2. Lokasi folder data

Aplikasi mencari folder data dalam urutan ini (`apps/cli/src/lib/db.ts`):

1. Argumen `--data <folder>` (juga dipakai oleh `/data <folder>` dan `/set dataDir <folder>`).
2. Variabel lingkungan `JAPANIZE_DATA`.
3. `dataDir` yang tersimpan di pengaturan (hanya jika berbeda dari nilai default).
4. Folder `data/` di akar repo (bawaan).

Jika tidak ada folder yang memuat `kosakata.csv`, aplikasi tetap berjalan tetapi tanpa kata.

Catatan:
- Nama file tidak peka huruf besar-kecil: `Kosakata.CSV` juga diterima.
- `data/sample/` adalah salinan kecil dari `data/` untuk demo. Ia hanya dipakai jika Anda menunjuknya
  lewat `--data` atau `JAPANIZE_DATA`.
- Saat folder bawaan `data/` dipakai untuk pertama kali, path absolutnya disimpan ke pengaturan. Sejak
  itu path tersimpan menjadi prioritas ke-3 (di atas `data/` bawaan, di bawah argumen dan env).
  Untuk mengganti folder, pakai `/set dataDir <folder>` atau `/data <folder>`.

---

## 3. Format `kosakata.csv`

### 3.1 Header (wajib persis)

```csv
id,word,category,subcategory,arti,lesson,notes,verb_group,dictionary_form,time_type,require_ni
```

- **11 kolom** (7 kolom dasar + 4 kolom opsional untuk fitur lanjutan)
- 7 kolom pertama wajib, 4 kolom terakhir opsional
- Header yang berbeda pada 7 kolom pertama membuat **seluruh deck gagal dimuat**.
- Kolom kosong pada kolom opsional dapat dibiarkan kosong.

### 3.2 Arti setiap kolom

| Kolom         | Wajib diisi  | Aturan                                                                          | Dipakai aplikasi untuk                                                              |
| ------------- | ------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `id`          | Ya           | Sebaiknya unik. Konvensi: `n101…` untuk kosakata umum, `c101…` untuk negara.    | Tidak dipakai oleh CLI. Paket `@japanize/sentences` menolak `id` kosong atau ganda. |
| `word`        | Ya           | Kata Jepang. Kosong menghasilkan kartu tanpa soal, **tanpa pesan error**.       | Soal (arah ja-id) dan jawaban Jepang                                                |
| `category`    | Ya           | Teks bebas dan konsisten (mis. `pronoun`, `profession`, `country`).             | Tidak dipakai quiz. Dipakai paket `@japanize/sentences` untuk memilih slot.         |
| `subcategory` | Boleh kosong | Teks bebas.                                                                     | Hanya dipakai bila slot pola memakai `exclude_subcategory` (lihat 6.1).             |
| `arti`        | Ya           | Jawaban Indonesia. Kosong membuat kata **tidak bisa dijawab benar**. Lihat 3.4. | Soal (arah id-ja) dan jawaban Indonesia                                             |
| `lesson`      | Ya           | Bilangan bulat. Lihat 3.5.                                                      | Pengelompokan pelajaran                                                             |
| `notes`       | Boleh kosong | Catatan untuk manusia.                                                          | Tidak dibaca logika. `attach_to=…` di sini hanya catatan dan tidak punya efek.      |
| `verb_group`     | Opsional     | Khusus verb: `ru-verb`, `u-verb`, atau `irregular`.                           | Digunakan engine `@japanize/sentences` untuk konjugasi verb ke bentuk ます.         |
| `dictionary_form`| Opsional     | Khusus verb: bentuk kamus (biasanya sama dengan `word`).                       | Digunakan engine `@japanize/sentences` untuk konjugasi verb ke bentuk ます.         |
| `time_type`      | Opsional     | Khusus time: `specific_time` atau `frequency`.                                  | Digunakan engine `@japanize/sentences` untuk conditional particle に.               |
| `require_ni`     | Opsional     | Khusus time: `true` atau `false`.                                               | Digunakan engine `@japanize/sentences` untuk conditional particle に.               |

### 3.3 Aturan CSV

- Pemisah kolom adalah koma. Nilai yang mengandung koma **wajib dikutip**: `"guru, dosen"`.
  Tanda kutip di dalam nilai ditulis dua kali: `""`.
- **Satu baris = satu kata.** Nilai tidak boleh pindah baris (multiline). Itu akan menghasilkan
  error "jumlah kolom tidak sesuai".
- Baris kosong diabaikan. Spasi di awal dan akhir nilai dipangkas. BOM dan akhir baris CRLF aman.
- Simpan dalam UTF-8. Di Excel, pilih **"CSV UTF-8 (Comma delimited)"**, bukan "CSV" biasa.

### 3.4 Aturan jawaban (`arti` dan `word`)

Aplikasi menerima lebih dari satu jawaban untuk tiap kata. Aturannya (sudah diuji dengan fungsi `judge`):

| Tulis di data                   | Yang diterima sebagai jawaban              | Catatan                                                                                               |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `arti`: `guru, dosen`           | `guru`, `dosen`, atau `guru, dosen`        | **Koma** memisahkan sinonim. Ini pola yang benar.                                                     |
| `arti`: `guru/dosen`            | Hanya `guru/dosen` (atau `guru dosen`)     | **`/` tidak dipisah.** `guru` saja ditolak. Lihat bagian 9.                                           |
| `arti`: `orang itu (sopan)`     | Hanya `orang itu sopan`                    | Kurung di `arti` ikut jadi bagian jawaban. `orang itu` saja ditolak. Pindahkan keterangan ke `notes`. |
| `word`: `だれ（どなた）`        | `だれ` atau `どなた`                       | Kurung Jepang berarti bentuk sopan. Ia **menggantikan kata terakhir**.                                |
| `word`: `あの ひと（あのかた）` | `あの ひと`, atau `あの あのかた` (keliru) | **Spasi sebelum kurung membuat hasil salah.** Tulis `あのひと（あのかた）`.                           |
| `word`: `～のひと`              | `～のひと` atau `のひと`                   | `～` **bukan wildcard**. Ia dibuang saat menilai. Hindari.                                            |

Hal lain yang perlu diketahui:
- Jawaban Indonesia mentoleransi typo kecil (hasil `close`), misalnya `orang itu sopn`.
- Jawaban Jepang boleh ditulis dalam kana, katakana, atau romaji. Itu diurus oleh aplikasi, bukan data.
- Yang ditulis di `arti` harus sesuai dengan yang akan diketik pengguna. Jika Anda ingin mengizinkan
  dua makna, pisahkan dengan koma.

### 3.5 Kolom `lesson`

- Harus berupa **bilangan bulat**. Teks seperti `satu` menghasilkan error.
- **Kosong dibaca sebagai `0`, tanpa error.** Selalu isi nomor pelajaran.
- Nomor pelajaran boleh tidak berurutan. `1` dan `3` tanpa `2` sudah diuji dan aman.
- Pilihan pelajaran di quiz: `all`, `1`, `1,3`, `2-4`.

### 3.6 Identitas kata dan duplikat

- Identitas sebuah kata di database adalah **`lesson|word` dengan semua spasi dibuang**
  (fungsi `cardKey`).
- Dua baris dengan `word` yang sama di pelajaran yang sama, termasuk jika hanya beda spasi,
  **tidak menghasilkan error**. Database hanya menyimpan baris **yang terakhir**. Ini sudah diuji.
- Kata yang sama di pelajaran berbeda diperbolehkan, karena kuncinya berbeda.

---

## 4. Cara menambah data

### 4.1 Menambah kata

1. Buka `kosakata.csv` dan tambahkan baris di **akhir pelajaran yang bersangkutan**. Lihat 4.3
   untuk alasannya.
2. Isi ketujuh kolom. Gunakan `id` yang belum dipakai, misalnya `n131` untuk kosakata umum.
3. Jika `word` atau `arti` memakai kurung atau sinonim, ikuti tabel di bagian 3.4.
4. Jalankan pemeriksaan di bagian 8.
5. Coba di aplikasi: `pnpm cli`, lalu `/words N` dan `/quiz N -n 5`.
6. Muat ulang deck: restart aplikasi, atau jalankan `/data <folder>`.

Contoh baris yang benar (bisa langsung ditambahkan di akhir pelajaran 1):

```csv
n131,ともだち,person_generic,neutral,teman,1,
n132,ほんや,institution,shop,toko buku,1,
n133,にほんご,phrase,language,bahasa jepang,1,
```

Contoh yang **salah** dan alasannya (jangan ditulis seperti ini):

| Baris yang salah                                | Masalah                                       | Yang benar                                   |
| ----------------------------------------------- | --------------------------------------------- | -------------------------------------------- |
| `n134,ねこ,animal,pet,kucing/meong,1,`          | `/` tidak dipisah, jadi `kucing` saja ditolak | `kucing, meong`                              |
| `n135,いぬ,animal,pet,"anjing (peliharaan)",1,` | Keterangan dalam kurung ikut jadi jawaban     | `anjing`, lalu `peliharaan` di kolom `notes` |
| `n136,ひと,person,,orang,,`                     | `lesson` kosong dibaca `0`                    | Isi nomor pelajaran, misalnya `1`            |

### 4.2 Menambah pelajaran

Cukup pakai nomor baru di kolom `lesson`. Tidak ada daftar pelajaran yang perlu didaftarkan.
Pelajaran itu langsung muncul di `/lessons`, `/words`, dan pilihan quiz. Nomor boleh melompat (lihat 3.5).

### 4.3 Urutan baris dan nomor kata

Nomor kata (`index`) dipakai di `/words`, `/edit`, dan `/rm`. Nomor ini adalah **posisi baris di
dalam pelajaran**, mulai dari 1.

- **Menambah di akhir pelajaran:** nomor kata yang sudah ada tidak berubah. Ini yang aman.
- **Menyisipkan di tengah:** semua nomor setelahnya bergeser. Kartu buatan sendiri (`/add`) juga ikut
  bergeser, karena nomornya disambung setelah nomor tertinggi dari file. Ini sudah diuji: sebuah kata
  buatan sendiri bernomor 3 menjadi nomor 4 setelah satu baris ditambahkan di atasnya.
- **Statistik tidak ikut bergeser.** Statistik diikat ke kata (lewat kuncinya), bukan ke nomor.

Jadi, jika Anda sering memakai `/edit N no` atau `/rm N no` untuk kata buatan sendiri, tambahkan kata
file baru di akhir pelajaran.

### 4.4 Mengubah dan menghapus kata

| Perubahan                                      | Efek                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Ubah `arti` atau `notes` saja                  | Aman. Statistik tetap.                                                                            |
| Ubah `word` (mis. memperbaiki kanji atau kana) | Dianggap kata baru. Statistik lama tertinggal di database dan tidak terpakai lagi.                |
| Ubah `lesson` sebuah kata                      | Sama seperti mengubah `word`, karena kunci ikut berisi nomor pelajaran.                           |
| Hapus baris dari CSV                           | Kata hilang dari quiz saat deck dimuat ulang. Statistiknya tertinggal di database.                |
| Ubah hanya spasi di `word`                     | Aman untuk statistik, karena spasi tidak masuk kunci. Tapi perhatikan kemungkinan duplikat (3.6). |

Kata buatan sendiri (`/add`) tidak hilang saat deck dimuat ulang. Jika kuncinya kebetulan sama dengan
baris file, versi dari file yang dipakai.

---

## 5. Bagaimana perubahan masuk ke aplikasi

Setiap kali deck dimuat (saat start, `/data <folder>`, atau `/set dataDir`), aplikasi melakukan ini
dalam satu transaksi (`importDeck`):

1. Menghapus semua kata dengan `source = 'deck'`.
2. Memasukkan ulang semua baris CSV (upsert berdasarkan kunci).
3. Menyambung ulang nomor kata buatan sendiri setelah nomor tertinggi dari file.
4. Menyinkronkan daftar pelajaran.

Akibatnya:
- **CSV adalah sumber kebenaran** untuk kata dari file. Jangan mengubah kata file langsung di database.
- Perubahan di CSV baru terlihat setelah deck dimuat ulang. Aplikasi tidak memantau file.
- Statistik dan riwayat sesi selalu tetap, karena tidak pernah dihapus oleh impor deck.

---

## 6. Format opsional dan file cadangan

### 6.1 `lesson.json` (pola kalimat)

Berkas ini berisi pola kalimat untuk pembuatan soal. **CLI memuatnya** dan dipakai untuk:
- Perintah `/kalimat` (alias `/sentence`)
- Layar Pola di aplikasi
- Unit Sentences di onboarding

Dibaca di `apps/cli/src/lib/pola.ts` (fungsi `loadPolaBank`).

Skema (`packages/sentences/src/types.ts`):

```json
[
  {
    "id": 1,
    "topic": "pernyataan_positif",
    "lesson": 1,
    "slots": {
      "subjek":   { "category": ["pronoun", "person_generic"] },
      "predikat": { "category": ["profession", "institution"] }
    },
    "variants": {
      "base": {
        "structure": [
          { "slot": "subjek" },
          { "particle": "は" },
          { "slot": "predikat" },
          { "ending": "です" }
        ]
      }
    }
  }
]
```

Aturan:
- `id`, `topic`, `lesson`, `slots`, dan `variants` wajib ada.
- Jenis token di `structure`: `{"slot": "…"}`, `{"particle": "…", "conditional": "slot.kolom"}`,
  `{"fixed": "…"}`, dan `{"ending": "…"}`.
- Setiap `slot` yang dipakai harus dideklarasikan di `slots`. Jika tidak, `loadPolaFromJson` menolak.
- `conditional` harus merujuk slot yang dipakai di varian yang sama.
- `category` pada slot harus cocok dengan kolom `category` di CSV. Jika tidak ada kata di kategori itu,
  pembuatan soal gagal dengan `GenerationError`.
- `exclude_subcategory` (opsional) membuang kata dengan `subcategory` tertentu dari slot. Pola 3 dan 6
  memakainya dengan `["first_person"]` supaya subjek tidak pernah `saya` pada pertanyaan seperti
  「わたしはだれですか」yang terdengar janggal.
- `words` (opsional) membatasi slot ke kata tertentu (harus persis sama dengan kolom `word`), supaya
  kalimatnya masuk akal, mis. `"words": ["ここ", "そこ", "あそこ"]`.
- Slot hanya diisi kosakata dari lesson pola tersebut atau sebelumnya.
- **Verb ditulis dalam bentuk dictionary form (bentuk kamus) di CSV**, bukan bentuk ます. Engine akan
  mengkonjugasi ke bentuk ます secara otomatis berdasarkan `verb_group`.
- Bila diikuti `ますか`, `ません`, `ました`, atau `ませんでした`, engine otomatis memakai stem-nya.
- `verb_form` hanya `"masu"` yang didukung.
- Partikel dapat memiliki `conditional` untuk merender secara kondisional berdasarkan field di kosakata
  (mis. `{"particle": "に", "conditional": "waktu.require_ni"}`).

Catatan kondisi saat ini: pola 6 (usia) memakai kategori `number`, yang sudah ada di CSV (3 baris).
Semua varian pola usia sekarang seharusnya berfungsi.

### 6.2 `curriculum.json` (opsional)

Berkas ini berisi konfigurasi kurikulum untuk onboarding. **CLI memuatnya** (jika ada) dan dipakai untuk:
- Menentukan level JLPT untuk setiap unit
- Mengatur urutan unit onboarding

Dibaca di `apps/cli/src/onboarding/curriculum.ts`. Jika berkas ini tidak ada, onboarding akan
berjalan tanpa kurikulum khusus.

### 6.3 Rekaman pelafalan (`data/audio/`)

Folder ini di-ignore git (`data/audio/*`), jadi rekaman tidak ikut ter-commit. Urutan pencarian:

1. Peta eksplisit `audio/audio-map.json`, misalnya `{ "わたし": "minna_shokyu_1_001.mp3" }`.
2. Konvensi nama: `audio/<teks Jepang tanpa spasi>.<ext>`, dengan ext `mp3`, `wav`, `ogg`, atau `m4a`.
   Contoh: `audio/わたし.mp3`.
3. Jika tidak ada rekaman dan OS menyediakan TTS (`say`, `espeak-ng`, atau SAPI di Windows), aplikasi
   memakai TTS itu dan menyimpan hasilnya di cache.

### 6.4 Format lain yang **tidak** didukung

- JSON atau Markdown untuk kosakata: **tidak didukung.** Aplikasi hanya membaca `kosakata.csv`.
- Ekspor progres (`word-stats.csv`, `grammar-stats.csv`, `quiz-sessions.json`, dan lainnya) berada di
  folder ekspor, bukan di folder data. Format ini hanya dipakai oleh `/export` dan `/import-progress`.

---

## 7. Pola grammar (`grammar.json`)

Pola grammar dibaca dari **`<folder data>/grammar.json`** (sama seperti `kosakata.csv`). Jika folder
data tidak punya berkas itu, aplikasi memakai `data/grammar.json` bawaan repo. Urutan array adalah
urutan belajar yang ditampilkan di `/patterns`.

Bentuk satu pola:

```json
{
  "id": "n-wa-n-desu",
  "title": "N1 は N2 です",
  "formula": "N1 + は + N2 + です",
  "level": "N5",
  "explanation": "…",
  "signature": "^.+は.+です$",
  "examples": [
    {
      "ja": "わたしはがくせいです。",
      "idn": "Saya adalah mahasiswa.",
      "tokens": ["わたし", "は", "がくせい", "です"],
      "idAnswers": ["Saya mahasiswa"]
    }
  ]
}
```

Aturan yang wajib dipatuhi:

1. **`id` pola bersifat stabil.** Mengubahnya membuat pola baru, dan statistik lama tertinggal.
2. **Tambahkan contoh di akhir daftar `examples`.** `id` contoh dibuat otomatis dari posisinya
   (`n-wa-n-desu#2`); jangan menulis `id` atau `patternId` di berkas. Menyisipkan atau menghapus contoh
   di tengah menggeser `id` contoh berikutnya, sehingga riwayat kesalahan (`grammar_mistakes`, yang
   menyimpan `example_id`) menunjuk contoh yang salah.
3. **`tokens`** adalah potongan kalimat untuk sentence builder. Gabungan semua token, setelah spasi
   dan tanda baca dibuang, harus sama dengan `ja` (juga setelah dibuang). Panjangnya 2 sampai 9 token.
4. **`acceptOrders`** (opsional) berisi urutan alternatif yang juga benar. Setiap urutan harus
   permutasi dari `tokens`.
5. **`signature`** dicocokkan ke kalimat yang sudah dinormalisasi: NFKC, tanpa spasi dan tanda baca.
   Tulis regex tanpa spasi atau tanda baca. `ja` dan setiap `jaAnswers` harus cocok dengan signature.
6. **`jaAnswers`** menambah jawaban Jepang yang diterima. **`idAnswers`** menambah jawaban Indonesia
   yang diterima.
7. **`level`** hanya boleh `N5`, `N4`, `N3`, `N2`, atau `N1`.

Loader (`loadGrammarFromJson` di `packages/grammar`) memeriksa semua aturan di atas sekaligus dan
menampilkan daftar masalahnya. Aplikasi tidak akan memakai berkas yang rusak.

Sinkronisasi ke database:
- Pola dari berkas disinkron ke SQLite (`seedGrammar`) hanya jika isinya berubah sejak sinkron
  terakhir (hash di tabel meta).
- Pola yang dihapus dari berkas hilang dari tabel pola, beserta contohnya. Statistik (`grammar_stats`)
  dan log kesalahan (`grammar_mistakes`) tetap tersimpan.

Validasi: `pnpm --filter @japanize/grammar test` menjalankan `grammar-data.test.ts`, yang memeriksa
`data/grammar.json` dengan `validatePattern`.

---

## 8. Checklist dan cara memeriksa data

### 8.1 Checklist sebelum commit

> **Note:** Checklist validasi data telah dipindahkan ke `TODO.md` di root package data.
> Silakan referensi file tersebut untuk checklist lengkap sebelum commit data.

### 8.2 Pemeriksaan cepat

Jalankan dari akar repo, setelah `pnpm install`:

```bash
node --import tsx --input-type=module -e "
const { loadDeck } = await import('./packages/core/src/index.ts');
let deck;
try { deck = loadDeck('./data'); } catch (e) { console.log('GAGAL:', e.message); process.exit(1); }
const seen = new Set(); const problems = [];
for (const cards of deck.lessons.values()) for (const c of cards) {
  const key = c.lesson + '|' + c.ja.replace(/\s+/g, '');
  if (seen.has(key)) problems.push('duplikat: ' + key);
  seen.add(key);
  if (!c.ja) problems.push('word kosong: lesson ' + c.lesson + ' no ' + c.index);
  if (c.idVariants.length === 0) problems.push('arti kosong: ' + c.ja);
  if (c.lesson === 0) problems.push('lesson 0 (kemungkinan kolom lesson kosong): ' + c.ja);
}
console.log('pelajaran:', [...deck.lessons].map(([n, cs]) => n + '=' + cs.length).join(' '));
console.log(problems.length ? problems.join('\n') : 'OK: tidak ada masalah');
"
```

Jika ada baris yang rusak, loader akan melempar error yang menunjuk nomor baris. Cara ini memeriksa
hal-hal berikut:
- struktur CSV (header, jumlah kolom, lesson berupa angka),
- duplikat kunci kata,
- `word` atau `arti` kosong,
- `lesson` yang bernilai 0 akibat kosong.

Ia **tidak** memeriksa `lesson.json`, dan tidak menilai arti atau keterangan yang keliru.

Catatan: jangan memakai `pnpm cli:run --fresh --data <folder> words --json` sebagai validasi. Jika CSV
rusak, perintah itu tetap mengembalikan `ok: true` dengan 0 kata, tanpa menampilkan pesan error.

### 8.3 Tes otomatis

- `pnpm test` menjalankan tes `grammar`, `core`, `database`, dan `cli`. Tes grammar memeriksa `grammar.json`.
- Tidak ada tes yang memeriksa isi `data/kosakata.csv`. Pemeriksaan di 8.2 mengisi celah itu. Mungkin
  layak dijadikan tes sendiri di masa depan.

---

## 9. Masalah data yang sudah diperbaiki

Berikut kata-kata yang sebelumnya bermasalah di `data/kosakata.csv` (commit `b9c1644`). Perbaikannya
sudah diterapkan di `kosakata.csv` dan salinannya di `data/sample/`. Tabel ini tetap dipertahankan
sebagai contoh kesalahan yang harus dihindari saat menambah data:

| Baris | `word`         | `arti` sebelumnya     | Masalah                                        | Perbaikan (sudah diterapkan)                    |
| ----- | -------------- | --------------------- | ---------------------------------------------- | ----------------------------------------------- |
| n102  | あなた         | `kamu/anda`           | `/` tidak dipisah. `kamu` saja ditolak.        | `kamu, anda`                                    |
| n108  | せんせい       | `guru/dosen`          | Sama seperti di atas.                          | `guru, dosen`                                   |
| n128  | しつれいですが | `permisi/maaf`        | Sama seperti di atas.                          | `permisi, maaf`                                 |
| n104  | あのかた       | `orang itu (sopan)`   | Kurung ikut jadi jawaban. `orang itu` ditolak. | `orang itu`, pindahkan "sopan" ke `notes`       |
| n105  | さん           | `sufiks nama (sopan)` | Sama seperti di atas.                          | `sufiks nama`, pindahkan ke `notes`             |
| n106  | ちゃん         | `sufiks nama (akrab)` | Sama seperti di atas.                          | `sufiks nama`, pindahkan ke `notes`             |
| n119  | どなた         | `siapa (sopan)`       | Sama seperti di atas.                          | `siapa`, pindahkan ke `notes`                   |
| n122  | おいくつ       | `berapa umur (sopan)` | Sama seperti di atas.                          | `berapa umur`, pindahkan ke `notes`             |
| n130  | こちらは       | `ini ~ (perkenalan)`  | Kurung dan `~` ikut jadi jawaban.              | `ini`, lalu pindahkan "(perkenalan)" ke `notes` |

Masalah lain yang tidak berkaitan dengan CSV:
- **Pola 6 (usia)**: kategori `number` sekarang sudah ada di CSV (3 baris), sehingga semua varian
  pola usia seharusnya berfungsi.
- **README root** menyebut bahwa tanpa `JAPANIZE_DATA`, aplikasi memakai `data/sample`. Kenyataannya,
  aplikasi memakai `data/`. Lihat bagian 2.

---

## 10. Pesan error dan penyebabnya

| Pesan                                                    | Penyebab                                                          | Perbaikan                                                    |
| -------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| `Header CSV tidak sesuai. Expected: …`                   | Nama kolom kurang, salah ketik, urutannya beda, atau huruf besar  | Samakan dengan bagian 3.1                                    |
| `Baris N: jumlah kolom tidak sesuai (expected 7, got X)` | Koma di `arti` tanpa kutip, nilai pindah baris, atau kolom kurang | Kutip nilai yang berisi koma, satukan baris, isi semua kolom |
| `Baris N: lesson harus angka, got "…"`                   | `lesson` berisi teks                                              | Ganti dengan bilangan bulat                                  |
| `Tidak menemukan file 'kosakata.csv' di: …`              | Path salah, atau nama file keliru                                 | Periksa folder dan nama file                                 |
| `CSV kosong`                                             | File kosong atau hanya berisi baris kosong                        | Tulis header dan data                                        |
| `Gagal membaca …`                                        | Izin file atau encoding                                           | Periksa file dan simpan ulang sebagai UTF-8                  |

Catatan tentang nomor baris: loader membuang baris kosong sebelum menghitung nomor baris. Jadi nomor
di pesan error bisa berbeda dari nomor baris di editor Anda jika ada baris kosong di file.
