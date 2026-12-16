# apps/web — HOLD (perencanaan saja)

Belum diimplementasi. Dibuat sekarang hanya supaya struktur folder sesuai rencana;
isinya placeholder.

## Rencana (saat digarap nanti)

- **Persistensi:** IndexedDB (lewat wrapper, mis. `idb`), skema analog
  `packages/database/src/schema` versi SQLite — tabel `lessons`, `cards`, `settings`,
  `quiz_sessions`, `quiz_answers`, `word_stats`.
- **Audio:** Web Audio API atau `HTMLAudioElement` untuk pelafalan (Phase 4),
  beda dari `apps/cli` yang memakai OS audio player.
- **UI:** React DOM (terpisah dari Ink di `apps/cli`), tapi berbagi logika domain
  lewat `packages/core`, `packages/database` (versi IndexedDB terpisah), dan
  `packages/hooks` (hook React yang sama idealnya dipakai lintas CLI & web, dengan
  implementasi I/O yang berbeda di belakangnya).
- **Offline:** service worker / PWA agar bisa dipakai tanpa koneksi, konsisten dengan
  "Indexed DB untuk versi web (offline)" di spesifikasi awal.
- Folder `src/components`, `src/pages`, `main.tsx` sudah disiapkan sebagai kerangka,
  belum ada isi.

Lihat `docs/todo/TODO.md` di root — web baru masuk setelah Phase 1-5 versi CLI selesai
atau sesuai keputusan selanjutnya.
