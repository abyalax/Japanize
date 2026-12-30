# data/

> **Panduan lengkap cara menambah dan mengubah data ada di [PANDUAN-DATA.md](./docs/PANDUAN-DATA.md)**
> (aturan CSV, aturan jawaban, urutan nomor kata, efek impor ulang, pemeriksaan, dan masalah data yang diketahui).
> Catatan: aplikasi hanya membaca `kosakata.csv`; bagian `lesson.json` di bawah ini hanya untuk paket `@japanize/sentences`.

Folder ini untuk pengaturan env `JAPANIZE_DATA` di japanize. Berisi file data kosakata
dan pola tata bahasa dalam format CSV dan JSON.

## Format Data

### Kosakata (CSV)

File `kosakata.csv` berisi daftar kosakata dengan format:

```csv
id,word,category,subcategory,arti,lesson,notes
n101,わたし,pronoun,first_person,saya,1,
n102,あなた,pronoun,second_person,kamu/anda,1,
```

Kolom:
- `id`: ID unik untuk kata
- `word`: kata dalam bahasa Jepang
- `category`: kategori kata (pronoun, profession, country, dll)
- `subcategory`: subkategori
- `arti`: terjemahan bahasa Indonesia (bisa beberapa arti dipisah koma)
- `lesson`: nomor pelajaran
- `notes`: catatan tambahan (opsional)

**Catatan:**
- Beberapa arti dipisah koma (`guru, dosen`) — salah satunya dianggap benar.
- Kurung `（...）` = bentuk sopan, keduanya diterima sebagai jawaban.
- `～` = placeholder.

### Pola Tata Bahasa (JSON)

File `grammar.json` berisi pola grammar untuk `/patterns`, `/build`, `/translate`, dan `/gstats`.
Formatnya dijelaskan di `PANDUAN-DATA.md` bagian 7.

File `lesson.json` berisi pola kalimat untuk pembelajaran tata bahasa. Format ini
digunakan oleh `@japanize/sentences`.

Contoh struktur:
```json
[
  {
    "id": 1,
    "topic": "pernyataan_positif",
    "lesson": 1,
    "slots": {
      "subjek": { "category": ["pronoun", "person_generic"] },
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

## Ekspor progres (`/export`, P4.1.1)

`/export [folder]` menulis isi database (bukan `JAPANIZE_DATA`) ke folder, dengan format
yang sama: data flat jadi CSV, data bersarang jadi JSON. Tidak ada Markdown.

| File                    | Format | Isi                                                                 |
| ----------------------- | ------ | ------------------------------------------------------------------- |
| `word-stats.csv`        | CSV    | `card_key,seen,correct,last_seen_at,due_at,ease,interval_days,reps` |
| `grammar-stats.csv`     | CSV    | `pattern_id,seen,correct,last_seen_at`                              |
| `quiz-sessions.json`    | JSON   | Tiap sesi quiz + jawabannya (nested)                                |
| `grammar-mistakes.json` | JSON   | Log kesalahan latihan grammar                                       |
| `settings.json`         | JSON   | Pengaturan tersimpan (arah, mode, dll)                              |
| `manifest.json`         | JSON   | Waktu ekspor + jumlah baris tiap file di atas                       |

`/import-progress <folder>` membaca folder ini kembali dan menggabungkannya (upsert,
dedup berdasarkan isi) ke database yang sedang dipakai — aman dijalankan berkali-kali.

## Audio, efek suara, dan jadwal ulang (P3)

- **Pelafalan (P3.1).** Untuk tiap jawaban, kata Jepang dilafalkan. Sumbernya, berurutan:
  1. rekaman sendiri di `<folder data>/audio/<teks Jepang tanpa spasi>.mp3` (atau `.wav`,
     `.ogg`, `.m4a`), misalnya `audio/わたし.mp3`;
     Untuk rekaman yang namanya tidak mengikuti teks (mis. Minna no Nihongo `minna_shokyu_1_001.mp3`),
     buat `audio/audio-map.json` berisi `{"わたし": "minna_shokyu_1_001.mp3"}`. Peta ini diprioritaskan.
     Folder `data/audio/` sudah di-ignore git, jadi rekaman tidak ikut ter-commit.
  2. TTS bawaan OS (macOS `say`, Linux `espeak-ng`/`espeak`, Windows SAPI), yang hasilnya di-cache
     di `<JAPANIZE_HOME>/cache/tts/`.
  Pemutaran memakai OS audio player: `afplay` (macOS), `paplay`/`mpv`/`aplay`/`ffplay` (Linux),
  atau PowerShell (Windows). Bila tidak ada program yang cocok, pemutaran dilewati tanpa error.
- **Efek suara (P3.2).** Benar, salah, dan pindah layar dibuat dari sintesis nada (WAV di
  `<JAPANIZE_HOME>/cache/sfx/`), tidak memakai berkas biner dari repo.
- **Pengaturan.** `/set sound on|off` dan `/set audio on|off` (keduanya aktif secara default).
  Matikan semuanya dengan `JAPANIZE_AUDIO=off`.
- **Jadwal ulang SRS (P3.5).** Jawaban memperbarui jadwal dengan varian SM-2: `/due` (atau
  `/quiz --due`) mengulang kata yang sudah jatuh tempo, paling terlambat dulu. `--due` dan
  `--weak` tidak bisa dipakai bersamaan. Kolom `ease`, `interval_days`, dan `reps` ikut diekspor.
- **Dashboard (P3.4).** `/stats` menampilkan progres per pelajaran (dikerjakan, dikuasai,
  akurasi) dan ringkasan 7 hari terakhir per tanggal lokal.

### Kanji (JSON)

File `kanji.json` dipakai layar Kanji di versi web: satu entri per huruf berisi `char`, `level` (N5/N4/N3), `meanings` (Inggris), `on`, dan `kun`, diurutkan per level lalu frekuensi pemakaian.

Sumber: [kanji-data](https://github.com/davidluzgouveia/kanji-data), hanya field turunan [KANJIDIC2](http://www.edrdg.org/wiki/index.php/KANJIDIC_Project) (© EDRDG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) dengan level dari [JLPT Resources](http://www.tanos.co.uk/jlpt/) milik Jonathan Waller (CC BY). Level JLPT ini perkiraan tidak resmi. Field WaniKani tidak diambil.
