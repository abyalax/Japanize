- [ ] P0 Core package
  - [x] Katalog, manifest, sesi putar, progres, tes, README
  - [ ] Isi `listening.json`
    - [ ] Jalankan script `manifest` pada folder audio asli
    - [ ] Dengarkan dan isi `lesson` + `section` untuk 87 trek
- [ ] P1 CLI
  - [ ] Konfigurasi folder: env `JAPANIZE_LISTENING`, default `<dataDir>/audio`
  - [ ] Player yang bisa dihentikan (`apps/cli/src/shared/lib/listeningPlayer.ts`)
    - [ ] Simpan child process dari `audio.playCandidates`
    - [ ] `stop()` saat ganti trek dan keluar layar, tanpa memicu `ended`
    - [ ] Tampilkan pesan bila tidak ada program pemutar
  - [ ] Perintah `/listening [pelajaran]` dan route di `@japanize/router`
  - [ ] Layar: daftar trek, Enter putar, `n`/`p` pindah, `r` mode ulang, Esc keluar
  - [ ] Mode statis `japanize run listening --json` (daftar saja)
- [ ] P2 Progres
  - [ ] Tabel `listening_progress(track_id, plays, last_played_at)`, SCHEMA_VERSION 6
  - [ ] Masuk `/export`, `/import-progress`
- [ ] P3 Web
  - [ ] Pengguna memilih file lokal (`<input type="file" multiple>`)
  - [ ] Simpan Blob + progres di IndexedDB
  - [ ] Layar listening dengan `HTMLAudioElement` (play, pause, seek, kecepatan)
  - [ ] Desain di artifact dulu, baru kode
- [ ] P4 Latihan
  - [ ] Transkrip bisa disembunyikan/ditampilkan
  - [ ] Soal pemahaman per trek (perlu data soal, belum ada)

Kasus yang harus diuji: folder kosong/tidak ada, `listening.json` rusak, program pemutar tidak ada,
pindah trek cepat (tidak boleh dua audio berbunyi), kuota IndexedDB penuh.
