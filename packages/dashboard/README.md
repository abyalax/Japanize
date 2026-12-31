# @japanize/dashboard

Engine read-only untuk laporan statistik (tab overview, kanji, vocabulary, grammar, review, history).
Pure TypeScript tanpa dependensi runtime. Rencana lengkap: `apps/cli/docs/dashboard/dashboard-plan.md`.

```ts
const dashboard = createDashboard({ sources, now, tzOffsetMinutes });
dashboard.view(); // view-model report aktif
dashboard.dispatch({ type: 'tab', dir: 1 });
dashboard.activate(); // { command: '/quiz 1' } | null
```

`sources.profile` dan `sources.activity` wajib. Port lain opsional: tanpa port, tab terkait tampil "Coming soon".
