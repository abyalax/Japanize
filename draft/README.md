# draft/

Draf yang belum masuk kode.

## listening/

- `conversation_qa.json`: soal dan kunci untuk 25 trek percakapan, ditulis dari transkrip `*.kanji.txt`. Setiap kunci punya `src`, kutipan transkrip yang jadi dasarnya.
- `comprehension.draft.md`: hasil generator. Berisi kunci percakapan dan daftar pertanyaan trek latihan (もんだい) dengan kunci `perlu audio`.
- `build_draft.py`: membangun ulang markdown dari JSON dan transkrip (`python3 draft/listening/build_draft.py`).

Status:
- Belum didengarkan. Semua kunci dibuat dari teks. Item bertanda ⚠️ punya transkrip yang janggal.
- Trek latihan (62 trek) belum punya kunci. Transkrip hanya berisi pertanyaan yang dibacakan, jawaban mahasiswa ada di audio.
