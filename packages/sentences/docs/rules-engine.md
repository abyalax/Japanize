# Dokumentasi Rules Engine: Quiz Pola Kalimat Bahasa Jepang

Spesifikasi teknis untuk membangun rules-based engine berbasis dua struktur data (`kosakata.csv` dan `lesson.json`).

> **Dokumentasi data format lebih lengkap ada di [`data/README.md`](../../data/README.md) dan [`data/docs/data-guidance.md`](../../data/docs/data-guidance.md).**

## 1. Ringkasan Arsitektur

Engine terdiri dari 4 komponen utama:

1. **Data layer** — `kosakata.csv` (leksikon) dan `lesson.json` (template gramatikal)
2. **Conjugation module** — fungsi rule-based untuk menurunkan bentuk ます dari `dictionary_form` + `verb_group`
3. **Generator** — slot-filling logic: pilih entri kosakata valid per slot, render token sesuai `structure`, evaluasi `conditional`
4. **Validator** — cek jawaban user terhadap kalimat gold-standard atau terhadap constraint pola

Alur data: `pola.slots.category` menentukan kosakata mana yang boleh mengisi tiap slot → generator menyusun `structure` jadi string kalimat → constraint (`conditional`, `require_ni`, dsb) dievaluasi saat render, bukan disimpan sebagai hasil statis.

## 2. Struktur Data: kosakata.csv

**Catatan penting**: File CSV ini sekarang memiliki 11 kolom (7 kolom dasar + 4 kolom opsional untuk fitur lanjutan). Kolom opsional (`verb_group`, `dictionary_form`, `time_type`, `require_ni`) digunakan oleh engine untuk konjugasi verb dan conditional particles.
Field per entri:

|                   |         |             |                                                                                                                 |
| ----------------- | ------- | ----------- | --------------------------------------------------------------------------------------------------------------- |
| Field             | Tipe    | Wajib       | Keterangan                                                                                                      |
| `id`              | string  | ya          | unik, prefix per kategori (`n`=noun/phrase, `v`=verb, `t`=time, `c`=country)                                    |
| `word`            | string  | ya          | bentuk dasar/kamus kata (hiragana, tanpa kanji untuk tahap ini)                                                 |
| `category`        | string  | ya          | label semantik utama — menentukan slot mana yang boleh diisi kata ini                                           |
| `subcategory`     | string  | tidak       | sub-label dalam kategori (mis. `person`, `age`, `education`)                                                    |
| `arti`            | string  | ya          | terjemahan Indonesia, lowercase                                                                                 |
| `lesson`          | integer | ya          | asal pelajaran di Minna no Nihongo                                                                              |
| `verb_group`      | string  | khusus verb | `ru-verb` / `u-verb` / `irregular` — dasar perhitungan konjugasi (wajib untuk verb)                             |
| `dictionary_form` | string  | khusus verb | bentuk kamus verb, dipakai modul konjugasi (sama dengan `word` untuk verb standar)                              |
| `time_type`       | string  | khusus time | `specific_time` / `frequency` (wajib untuk time yang butuh conditional particle)                                |
| `require_ni`      | boolean | khusus time | menentukan apakah partikel に wajib menyertai kata waktu ini (wajib untuk time yang butuh conditional particle) |
| `notes`           | string  | tidak       | catatan bebas (mis. `attach_to=angka` untuk suffix)                                                             |

Catatan desain:

- `category` BUKAN representasi peran SPOK. `category` = tipe leksikal kata itu sendiri. Peran gramatikal (subjek/predikat/waktu) ditentukan oleh `slot` di level pola, yang merujuk ke satu atau lebih `category` yang valid.
- Jangan simpan bentuk konjugasi (masu-stem, て-form, dst) sebagai field manual di kosakata. Field manual yang disimpan cukup `dictionary_form` + `verb_group`; semua bentuk turunan dihitung oleh conjugation module. Ini mengurangi beban entry data secara signifikan untuk ratusan kosakata.
- Kata yang bersifat fixed expression (はじめまして, どうぞよろしくおねがいします) tetap masuk kosakata (karena perlu diajarkan/di-translate) tapi TIDAK dirujuk oleh slot pola manapun — ini dipakai untuk kategori pola terpisah di luar scope slot-filling (lihat bagian 9).
- Kategori `weekday` telah diubah ke `time` untuk mendukung conditional particle に. Semua entry weekday sekarang memiliki category `time` dengan proper `time_type` dan `require_ni` fields.

## 3. Struktur Data: lesson.json

Struktur per entri pola:

```json
{
 "id": 1,
 "topic": "nama_topik",
 "lesson": 1,
 "slots": {
 "nama_slot": { "category": ["category_valid_1", "category_valid_2"] }
 },
 "variants": {
 "nama_variant": {
 "structure": [
 { "slot": "nama_slot" },
 { "particle": "partikel_tetap" },
 { "particle": "partikel_kondisional", "conditional": "field_syarat" },
 { "fixed": "kata_tetap_non_partikel" },
 { "ending": "akhiran_kalimat" }
 ],
 "notes": "opsional"
 }
 }
}
```

Jenis token dalam `structure`:

|                            |                                                                     |                                                        |
| -------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| Token key                  | Fungsi                                                              | Contoh                                                 |
| `slot`                     | diisi dari kosakata sesuai `category` slot tsb                      | `{"slot": "subjek"}`                                   |
| `particle`                 | partikel gramatikal tetap (は, も, の, に, か)                      | `{"particle": "は"}`                                   |
| `particle` + `conditional` | partikel yang hanya dirender jika syarat terpenuhi                  | `{"particle": "に", "conditional": "time.require_ni"}` |
| `fixed`                    | kata/frasa tetap, bukan partikel, bukan slot (だれ, さい, なんさい) | `{"fixed": "だれ"}`                                    |
| `ending`                   | akhiran penutup kalimat (です, じゃありません, ですか)              | `{"ending": "です"}`                                   |

Format path `conditional` adalah `"<slot>.<field>"` — generator mem-resolve ini ke field pada entri kosakata yang sedang mengisi slot tersebut saat runtime.

## 4. Relasi Slot ↔ Kategori

Satu slot bisa menerima banyak `category` (array), dan satu `category` bisa dipakai banyak slot di pola berbeda. Contoh dari lesson 1:

- Slot `subjek` menerima `["pronoun", "person_generic", "profession", "country"]` di pola 1, tapi hanya `["pronoun", "person_generic"]` di pola 3 — karena secara gramatikal/semantik "だれ" (siapa) tidak masuk akal ditanyakan ke `profession` atau `country` secara langsung.
- Validasi generator harus selalu membaca `slots.<nama_slot>.category` dari pola aktif, bukan hardcode daftar kategori global, karena cakupan valid berbeda per pola.

Aturan untuk nambah kategori baru: tambahkan ke `kosakata.category` lalu daftarkan ke `pola.slots.*.category` yang relevan — tidak perlu ubah struktur `structure` pola.

## 5. Logika Konjugasi Verb (Rule-Based)

Input: `dictionary_form` + `verb_group`. Output: ます-stem dan bentuk ます.

**ru-verb**: buang suku kata akhir る → itu stem-nya.

```
おきる → stem: おき → ます-form: おきます
ねる → stem: ね → ます-form: ねます
```

**u-verb**: ganti akhiran baris u → baris i (sesuai tabel gojuon), lalu tambah ます.

```
やすむ (む→み) → stem: やすみ → ます-form: やすみます
```

Tabel mapping akhiran u-verb yang perlu di-hardcode di fungsi konjugasi: う→い, く→き, ぐ→ぎ, す→し, つ→ち, ぬ→に, ぶ→び, む→み, る→り (u-verb berakhiran る perlu disambiguasi manual dari ru-verb, karena bentuk kamus sama-sama berakhiran る).

**irregular**: する dan くる tidak ikut aturan di atas, mapping manual:

```
する → します
くる → きます
```

**Compound verbs ending with する** (mis. べんきょうする): dianggap sebagai u-verb pattern dengan aturan khusus:
```
べんきょうする → べんきょうします
```
Ini dicapai dengan menambahkan `します` ke base verb tanpa `する`.

Field `verb_group: "irregular"` memberi sinyal ke fungsi konjugasi untuk lookup tabel manual, bukan menjalankan rule u/ru.

Modul ini harus jadi fungsi terpisah (`conjugate(dictionary_form, verb_group) -> {stem, masu_form}`), dipanggil oleh generator saat render slot verb — bukan hasil pre-computed yang disimpan di kosakata.

## 6. Alur Generator (Slot-Filling)

Urutan proses untuk generate satu kalimat dari satu `variant` pola:

1. Ambil entri pola + variant yang dipilih (acak atau spesifik).
2. Untuk tiap `{"slot": ...}` di `structure`, filter kosakata yang `category`-nya ada di `slots.<nama_slot>.category`, pilih satu entri (acak, atau dengan bobot berdasarkan `lesson` kalau mau constrain ke lesson tertentu).
3. Untuk tiap entri slot bertipe verb yang terpilih, jalankan `conjugate()` untuk dapat bentuk ます sesuai `verb_form` pola (saat ini selalu ます, tapi field ini disiapkan untuk bentuk lain di lesson lanjut).
4. Untuk tiap `{"particle": ..., "conditional": ...}`, resolve path conditional ke field kosakata slot terkait; render partikel hanya jika kondisi `true` (mis. `require_ni == true`), skip jika `false`.
5. Gabungkan semua token terpilih sesuai urutan `structure` jadi satu string kalimat.
6. Simpan juga representasi terstruktur (list token + entri kosakata yang dipakai) — dibutuhkan untuk membuat distractor dan untuk scoring jawaban user, bukan cuma string akhir.

## 7. Alur Validasi Constraint

Constraint saat ini seluruhnya bertipe conditional-particle (field `require_ni` pada kategori `time`). Validator constraint menjalankan ulang langkah 4 generator terhadap kalimat yang akan diperiksa:

- Ambil entri kosakata yang mengisi slot `time` pada kalimat tsb.
- Baca `require_ni`-nya.
- Bandingkan dengan ada/tidaknya partikel に pada posisi yang sesuai di kalimat input.
- Mismatch → tandai error spesifik ("partikel に hilang" / "partikel に seharusnya tidak ada"), bukan sekadar salah/benar biner — ini penting untuk feedback quiz.

Pola constraint baru di lesson lanjut (mis. penggunaan で vs に untuk lokasi) sebaiknya mengikuti pola yang sama: field boolean/kategori di kosakata + `conditional` path di pola, bukan logic khusus per constraint yang di-hardcode di validator.

## 8. Validasi Jawaban User (Input Matching)

Karena output Jepang tidak berspasi, user bisa mengetik tanpa pemisah token. Dua pendekatan:

- **Exact-match terhadap gold sentence**: paling sederhana, tapi rapuh terhadap variasi kosakata yang sama-sama valid mengisi slot yang sama.
- **Token-level matching**: pecah input user dengan tokenizer (mis. Kuromoji/Sudachi/MeCab — di luar scope dua struktur data ini, perlu dependency eksternal), lalu cocokkan tiap token ke token yang diharapkan dari representasi terstruktur hasil generator (bagian 6 poin 6), termasuk toleransi partikel yang conditional.

Untuk tahap awal engine (lesson 1 saja, data kecil), exact-match terhadap daftar kemungkinan jawaban valid (bukan cuma satu gold sentence) sudah cukup — generator bisa precompute semua kombinasi valid untuk satu variant pola kalau ruang kosakatanya kecil.

## 9. Rencana Scaling per Lesson

- Tambah kosakata/pola bertahap per lesson, bukan isi semua kosakata buku sekaligus (sudah disepakati sebelumnya).
- Kategori kosakata baru (mis. `number`, `place`, `adjective`) ditambah hanya saat pola yang membutuhkannya mulai dibuat — field `slots.*.category` di pola yang baru akan mereferensikan kategori tsb.
- Fixed expression (greeting, dst) dikumpulkan di kategori pola terpisah di luar slot-filling, misalnya `greeting_exchange`, yang hanya berisi urutan frasa tetap tanpa slot — relevan untuk quiz jenis "susun dialog", bukan "isi pola".
- Bentuk verb selain ます (ない, て, た) ditambahkan sebagai output tambahan dari conjugation module (bagian 5), dipicu oleh field `verb_form` baru di level pola — tidak mengubah struktur `kosakata.json`.

## 10. Gap & To-Do

- ~~Kategori `number` belum punya entri kosakata~~ - SUDAH ADA (v03048: せん, dll)
- ~~Tabel mapping akhiran u-verb dan disambiguasi u-verb vs ru-verb berakhiran る belum diimplementasi sebagai kode~~ - SUDAH DIIMPLEMENTASI di <ref_file file="C:\Users\abya\typescript\japanize\packages\sentences\src\conjugation.ts" lines="12-22" />
- Tokenizer untuk validasi jawaban bebas (bagian 8) belum dipilih/diintegrasikan.
- Gold-standard examples per pola/variant belum dibuat — dibutuhkan untuk testing generator dan untuk distractor pilihan ganda.
- Distractor rules (partikel salah umum, dsb) belum didefinisikan sebagai data terpisah.
- **BARU**: Kategori `weekday` sudah diubah ke `time` dengan proper fields untuk conditional particles
- **BARU**: Compound verbs ending with する (mis. べんきょうする) perlu penangan khusus di conjugation module