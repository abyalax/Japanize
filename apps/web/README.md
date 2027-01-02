# apps/web

Japanize versi web: Vite + React + Tailwind 3.4, mobile-first (390×844). Progres ada di `TODO.md`,
aturan UI di `docs/ui-plan.md`.

## Perintah

```bash
pnpm --filter @japanize/web dev
pnpm --filter @japanize/web build
pnpm --filter @japanize/web typecheck
pnpm --filter @japanize/web test
pnpm --filter @japanize/web exec playwright install chromium   # sekali saja
pnpm --filter @japanize/web test:screenshot
pnpm --filter @japanize/web fonts:subset    # setelah data/ berubah
```

## Pasang di HP lewat Tailscale

Desktop hanya dibutuhkan saat memasang atau memperbarui app. Setelah tersimpan di HP, app jalan offline.
HTTPS wajib karena service worker tidak aktif lewat `http://192.168.x.x`.

### Sekali saja

1. Pasang Tailscale di desktop (Windows), lalu login dari ikon di system tray:

   ```bash
   winget install Tailscale.Tailscale
   ```

2. Pasang app Tailscale di HP, login dengan akun yang sama.
3. Di [admin console, halaman DNS](https://login.tailscale.com/admin/dns), aktifkan **MagicDNS** dan **HTTPS Certificates**.
   Nama PC dan tailnet akan tercatat di log sertifikat publik, jadi hindari nama yang sensitif.

### Jalankan di desktop

```bash
pnpm install
pnpm --filter @japanize/web build
pnpm --filter @japanize/web preview --port 4173 --strictPort
```

Di terminal lain:

```bash
tailscale serve --bg 4173      # prints the https://<pc-name>.<tailnet>.ts.net URL
tailscale serve status         # show the URL again
```

### Pasang di HP

1. Buka URL `https://...ts.net` (Tailscale di HP harus aktif).
2. iOS: Safari → Share → **Add to Home Screen**. Android: Chrome → **Install app**.
3. Buka dari ikon selagi desktop masih menyala, tunggu beberapa detik.
4. Tes dengan mode pesawat.

Selesai memasang, matikan akses dari desktop:

```bash
tailscale serve reset          # --bg keeps serving until reset, even after a reboot
```

### Memperbarui app

Ulangi "Jalankan di desktop", buka app di HP saat Tailscale aktif, tutup sepenuhnya, lalu buka lagi.
Progres tetap ada selama URL sama (nama PC dan tailnet tidak diganti) dan ikon tidak dihapus.

## Struktur

| Folder                | Isi                                 | Boleh mengimpor                            |
| --------------------- | ----------------------------------- | ------------------------------------------ |
| `src/app`             | providers, router                   | semua                                      |
| `src/layouts`         | kerangka halaman                    | `components`, `lib`                        |
| `src/components`      | komponen desain; `ui/` untuk shadcn | `components`, `lib`                        |
| `src/features/<nama>` | `screens`, `components`, `hooks`    | fitur sendiri, `components`, `data`, `lib` |
| `src/data`            | repository                          | `data`, `lib`                              |
| `src/lib`             | utilitas dan theme                  | `lib`                                      |

Aturan impor dijaga `test/architecture.test.ts`.

## Komponen dan router

- Galeri semua komponen: jalankan `dev`, buka `/dev/components` (tidak ikut build produksi).
- Kerangka halaman dirakit di `src/app/shell/AppShell.tsx`; `layouts/` hanya presentasional.
- Menu (bottom nav, drawer, sidebar desktop) hanya diubah di `src/app/navigation.ts`.
- `components/ui/sidebar*.tsx` dan `sheet.tsx` berasal dari shadcn v3 yang dipangkas; jangan ditimpa lewat CLI shadcn.
- Data: fitur memakai `useQuery`/`useRepositories` dari `src/data/context.ts`, bukan `idb` langsung. Seed dari folder `data/` diulang otomatis bila isinya berubah; kata buatan pengguna dipertahankan.
- Menaikkan `SCHEMA_VERSION` SQLite berarti menambah migrasi di `src/data/idb/schema.ts` (dijaga test).
- Pencarian (Fuse) ada di `@japanize/core/search`, dipakai bersama CLI.
- Desain yang belum ada artboard-nya dicatat di `docs/design-p8-p9.md`.
- Route dibuat di `src/app/router`. Layar yang sudah ada didaftarkan di `views.tsx`; sisanya `PlaceholderScreen`.
- Pindah halaman lewat `useNavigator()`, bukan `Link`, supaya aturan history sesi berlaku.
- Layar sesi memasang `<SessionGuard active={belumSelesai} />`.
- Hosting produksi harus mengarahkan semua path ke `index.html` (belum dikonfigurasi: tergantung host).
- PWA: `pwa/plugin.ts` menulis `sw.js` berisi semua hasil build (hanya di `build`/`preview`, tidak di `dev`). Versi baru aktif setelah semua tab ditutup. App diasumsikan berada di root domain.
- Layar selain dashboard dimuat lazy (`app/router/views.tsx`); di test, tunggu elemennya dengan `findBy*`.
- Deck hasil import ditandai di store `meta`, sehingga seed tidak menimpanya. Export progres memakai nama file yang sama dengan CLI.

## Catatan

- `src/styles/tokens.css` harus sama dengan `docs/ui-tokens.css` (dijaga test).
- Warna Tailwind berupa `var(--...)`; modifier opacity (`bg-primary/10`) tidak bekerja.
- Kode yang butuh Node ada di `@japanize/core/node` dan `@japanize/shared/logger`; jangan diimpor di sini.
