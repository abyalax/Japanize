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
```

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

## Catatan

- `src/styles/tokens.css` harus sama dengan `docs/ui-tokens.css` (dijaga test).
- Warna Tailwind berupa `var(--...)`; modifier opacity (`bg-primary/10`) tidak bekerja.
- Kode yang butuh Node ada di `@japanize/core/node` dan `@japanize/shared/logger`; jangan diimpor di sini.
