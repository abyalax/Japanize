# TODO - Data Package

## Checklist Validasi Data

### Checklist sebelum commit

- [ ] Header CSV tepat 7 kolom, nama dan urutannya sama dengan bagian 3.1.
- [ ] Setiap baris tepat 7 kolom, dan tidak ada baris yang terpecah.
- [ ] `word`, `arti`, dan `lesson` terisi. `lesson` berupa bilangan bulat, bukan kosong.
- [ ] Tidak ada `word` ganda di pelajaran yang sama, termasuk yang hanya beda spasi.
- [ ] Sinonim dipisah dengan koma, bukan `/`.
- [ ] Keterangan seperti `(sopan)` tidak ditulis di `arti`.
- [ ] Bentuk sopan `（…）` ditulis tanpa spasi sebelum kurung.
- [ ] `id` unik.
- [ ] Pemeriksaan di 8.2 melaporkan `OK`.
- [ ] `pnpm test` lulus.
- [ ] Dicoba di aplikasi: `/words N` dan `/quiz N -n 5`.

### Pemeriksaan cepat

Referensi: `docs/data-guidance.md` section 8.2 untuk langkah-langkah pemeriksaan cepat.
