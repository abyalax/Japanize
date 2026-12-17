# data/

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

File `lesson.json` berisi pola kalimat untuk pembelajaran tata bahasa. Format ini
digunakan oleh `@japanize/pola-engine`.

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

## Memakai folder data asli kamu

```powershell
$env:JAPANIZE_DATA = "C:\Users\abya\OneDrive\Documents\Jepang\Kosakata"
pnpm cli
```

Tanpa `JAPANIZE_DATA`, japanize mencari (berurutan): argumen CLI pertama → env
`JAPANIZE_DATA` → `dataDir` tersimpan di settings (sesi sebelumnya) → `./data`.

## Ekspor progres (`/export`, P4.1.1)

`/export [folder]` menulis isi database (bukan `JAPANIZE_DATA`) ke folder, dengan format
yang sama: data flat jadi CSV, data bersarang jadi JSON. Tidak ada Markdown.

| File                    | Format | Isi                                             |
| ----------------------- | ------ | ------------------------------------------------ |
| `word-stats.csv`        | CSV    | `card_key,seen,correct,last_seen_at,due_at`       |
| `grammar-stats.csv`     | CSV    | `pattern_id,seen,correct,last_seen_at`            |
| `quiz-sessions.json`    | JSON   | Tiap sesi quiz + jawabannya (nested)              |
| `grammar-mistakes.json` | JSON   | Log kesalahan latihan grammar                     |
| `settings.json`         | JSON   | Pengaturan tersimpan (arah, mode, dll)            |
| `manifest.json`         | JSON   | Waktu ekspor + jumlah baris tiap file di atas     |

`/import-progress <folder>` membaca folder ini kembali dan menggabungkannya (upsert,
dedup berdasarkan isi) ke database yang sedang dipakai — aman dijalankan berkali-kali.
