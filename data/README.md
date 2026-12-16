# data/

Folder ini untuk pengaturan env `JAPANIZE_DATA` di japanize. `data/sample/` berisi contoh
kecil (2 pelajaran) hanya untuk uji lokal dashboard/loader — bukan dataset belajar
sungguhan.

## Format (sama seperti sumber data Markdown kamu)

Dua file markdown dalam satu folder, nama file harus mengandung `Japanese` dan
`Indonesian`:

```
Kosakata - Japanese.md
Kosakata - Indonesian.md
```

Isi: heading `# Pelajaran N`, lalu satu kata per baris. Baris ke-n di file Jepang
dipasangkan dengan baris ke-n di file Indonesia pada pelajaran yang sama. Baris yang
diawali `>` atau berisi garis pemisah (`----`, `====`, dst) diabaikan.

- Kurung `（...）` = bentuk sopan, keduanya diterima sebagai jawaban.
- `～` = placeholder.
- Beberapa arti dipisah koma (`guru, dosen`) — salah satunya dianggap benar.

## Memakai folder data asli kamu

```powershell
$env:JAPANIZE_DATA = "C:\Users\abya\OneDrive\Documents\Jepang\Kosakata"
pnpm cli
```

Tanpa `JAPANIZE_DATA`, japanize mencari (berurutan): argumen CLI pertama → env
`JAPANIZE_DATA` → `dataDir` tersimpan di settings (sesi sebelumnya) → `./data`
(contoh di atas).
