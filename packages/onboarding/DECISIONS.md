# Keputusan implementasi

Hal-hal yang dibiarkan terbuka oleh `docs/onboarding/onboarding-plan.md` dan diputuskan saat membuat engine.
Semuanya bisa diubah tanpa mengubah kontrak publik.

1. **"Unit N" pada `interleaved`** = urutan unit di dalam level (bukan nomor global), sehingga level N4 yang
   mulai di Lesson 6 tetap berpasangan dengan Grammar ke-1 level N4. Track yang tidak punya unit pada ronde itu dilewati.
2. **`skipped` dan `unavailable` selalu diturunkan**, tidak disimpan. Prioritas status: `unavailable` > `passed` >
   `skipped` > `in-progress` > `available`. Karena itu `/level` turun otomatis mengembalikan unit ke `available`,
   dan progres lulus tidak pernah hilang.
3. **Level awal efektif**: pilihan pengguna selalu disimpan; bila levelnya belum punya unit siap, level siap
   terdekat dipakai (seri dimenangkan level yang lebih mudah). Konten baru otomatis mengaktifkan pilihan asli.
4. **`requires`**: prasyarat yang belum siap (`ready: false`) diabaikan agar pengguna tidak buntu; prasyarat
   `skipped` dianggap terpenuhi. Bila prasyarat saling mengunci (siklus), rekomendasi jatuh ke unit terbuka
   pertama dengan alasan `requires-ignored`.
5. **Gating**: unit yang belum waktunya = ada unit terbuka sebelum posisinya di journey atau prasyarat belum
   terpenuhi. `soft` → `warn`, `hard` → `blocked`. Mengulang unit yang sudah lulus selalu `ok`.
6. **Jumlah soal** per unit = `min(minQuestions[track], itemCount)` (unit kecil tidak mustahil lulus). Nilai ini
   juga diteruskan ke `TrackProvider.launch(ref, { questions })` agar `-n` sejalan dengan ambang lulus.
7. **Sesi dihentikan** (`total` < jumlah soal): hasil `incomplete`, percobaan tidak dihitung, unit `in-progress`.
   Saat briefing → running, unit juga ditandai `in-progress` agar tetap terlihat bila aplikasi tertutup.
8. **Gagal berturut-turut** disimpan sebagai flag `failures.<track>.<n>` pada `ProgressStore` (bukan kolom baru
   di schema v4). Adapter SQLite memetakan flag ke `settings` bernama `onboarding.<key>`.
9. **Mode lebih ringan**: provider yang menentukan lewat `LaunchSpec.easierMode`; engine hanya menaikkannya ke
   posisi teratas setelah `failuresBeforeEasierMode` kegagalan berturut-turut. Kata lemah dan streak datang dari
   host lewat `UnitResult.weak` / `bestStreak`; "ulangi kata yang salah" memakai command `/retry`.
10. **Progres per track** menghitung unit siap yang tidak dilewati (`passed/total`), sehingga N5 yang dilewati
    tidak menggelembungkan penyebut.
