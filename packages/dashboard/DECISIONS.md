# Keputusan implementasi

- Level heatmap memakai tercile sel aktif (0 kosong, 1-3 makin aktif), sesuai tiga glyph di legenda.
- Durasi >= 1 jam ditampilkan `1h 05m`.
- Aktivitas grammar (dari `grammar_attempts`) masuk streak, heatmap, dan "Today". Accuracy dan fast recall tetap hanya
  dari quiz kosakata.
- Retention belum punya definisi data: widget `-` dengan alasan `retention-not-tracked`.
- Tiap report dibaca saat pertama dibuka lalu di-cache sampai `R`.
- Riwayat sesi di SQLite dibatasi 200 sesi, sehingga streak, akurasi, dan heatmap dihitung dari sesi yang tersimpan.
