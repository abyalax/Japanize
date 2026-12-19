# @japanize/onboarding

Engine onboarding Japanize: peta belajar (journey) lintas track **lesson / grammar / sentences**, kebijakan lulus
dan gating, state machine alur layar, serta view-model per layar. Rencana lengkap:
[`docs/onboarding/onboarding-plan.md`](../../docs/onboarding/onboarding-plan.md).

**Aturan paket** (sama seperti `@japanize/sentences`): zero runtime dependency, tanpa `fs`, tanpa SQLite, tanpa
Ink/React, dan tidak meng-import `@japanize/core|database|sentences|shared`. Semua konten dan penyimpanan masuk
lewat port; render membaca view-model. Arah dependensi hanya `apps/cli` → `@japanize/onboarding`.

## Struktur

```text
src/
  model/      Track/Unit/Step/Progress/Policy (tipe) + helper level JLPT & UnitRef
  ports/      TrackProvider, ProgressStore, Clock, createMemoryStore()
  journey/    buildJourney(providers, strategy), resolveSteps (status), level awal efektif
  policy/     completion (lulus/gagal/incomplete), gating (soft/hard), recommend, default policy
  flow/       state machine murni: transition(state, event, ctx)
  view/       view-model: welcome, roadmap, dashboard, briefing, result
  engine.ts   createOnboarding(): satu-satunya objek yang diajak bicara UI
```

## Pakai

```ts
import { createOnboarding, createMemoryStore } from '@japanize/onboarding';

const engine = createOnboarding({
  providers, // TrackProvider[] — diimplementasi adapter di apps/cli
  store: createMemoryStore(), // atau adapter SQLite (P6.2)
  policy: { gating: 'soft' }, // opsional, Partial<OnboardingPolicy>
});

engine.next(); // langkah berikutnya (null bila kosong / semua lulus)
engine.dashboard(); // kartu "Langkah berikutnya" + progres per track
engine.roadmap(); // peta belajar per level, per unit/track
engine.dispatch({ type: 'enter' }); // alur layar (welcome → ... → completed)
engine.recordResult({ ref, total: 10, correct: 9, at: new Date().toISOString() });
```

Engine menghitung ulang journey dari provider + store pada setiap panggilan, jadi konten baru langsung muncul
dan progres unit yatim diabaikan (tidak dihapus). `listUnits()` pada provider sebaiknya murah (memoize di adapter).

## Alur layar

`dispatch(event)` mengembalikan `FlowState` baru; layar membaca `engine.state()`:

| State         | Event utama                                     | Menuju                                      |
| ------------- | ----------------------------------------------- | ------------------------------------------- |
| `welcome`     | `enter` / `choose{level}` / `skip` (= `back`)   | `startChoice` · `roadmap` · `dataCheck`     |
| `dataCheck`   | `enter` (cek ulang)                             | `startChoice` (hanya diam bila konten kosong) |
| `startChoice` | `choose{level}` / `enter` / `skip` / `back`     | `roadmap` (atau tawaran level siap terdekat) |
| `roadmap`     | `open{ref}` / `enter` / `toggleStrategy`        | `briefing` · `completed`                    |
| `briefing`    | `enter` / `setMode{mode}` / `back`              | `running` · `roadmap`                       |
| `running`     | `stop` / `back`; host memanggil `recordResult`  | `briefing` · `result`                       |
| `result`      | `enter` (opsi pertama) / `pick{option}` / `back`| `briefing` · `running` · `completed` · `roadmap` |
| `completed`   | `enter` / `back`                                | `roadmap`                                   |

`reset` mengulang pengantar (`/welcome`) tanpa menyentuh progres; hapus progres lewat `engine.resetProgress()`
(`/learn reset`, konfirmasi ada di UI). Layar akar (`roadmap`, `dataCheck`) mengabaikan `back`: host yang menutup view.

Engine **tidak menjalankan** quiz. State `running` hanya membawa `LaunchSpec` (mis. `/quiz 1 -m type -n 10`); host
menjalankannya lalu melaporkan hasil lewat `recordResult`.

## Keputusan di luar sketsa rencana

Lihat [`DECISIONS.md`](./DECISIONS.md).
