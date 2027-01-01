# @japanize/listening

Core latihan listening untuk CLI dan web. Tidak berisi file audio dan tidak memutar suara sendiri: host yang memutar.

## Data

- Audio ada di folder milik pengguna (jangan di-commit, materi berhak cipta).
- Nama file: `minna_shokyu_<buku>_<nomor>.{mp3,wav,ogg,m4a}`, boleh di dalam subfolder.
- Daftar 87 file yang ada sekarang: `apps/cli/docs/audio/README.md`.
- Pemetaan trek ke pelajaran/bagian belum diketahui. Isi di `listening.json` pada folder audio.

Buat template (tidak menimpa file lama):

```bash
pnpm --filter @japanize/listening manifest "<folder-audio>"
```

```json
{
  "version": 1,
  "tracks": {
    "minna_shokyu_1_001": {
      "lesson": 1,
      "section": "conversation",
      "title": { "id": "...", "en": "...", "ja": "かいわ" },
      "transcript": "..."
    }
  }
}
```

Isi di atas hanya contoh bentuk, bukan isi trek 001 yang sebenarnya.
`section`: `vocabulary`, `sentence-pattern`, `example`, `conversation`, `drill`, `exercise`.

## API

| Entry                      | Ekspor                                                                                                                                       |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `@japanize/listening`      | `parseManifest`, `buildCatalog`, `filterTracks`, `manifestTemplate`, `createSession`, `reduce`, `currentTrack`, `markCompleted`, `summarize` |
| `@japanize/listening/node` | `loadCatalog`, `writeManifestTemplate`                                                                                                       |

```ts
const { tracks, warnings } = loadCatalog(dir);
let session = createSession(filterTracks(tracks, { lesson: 1 }), 'all');
session = reduce(session, { type: 'next' });
```

Kontrak host: putar `currentTrack(session)` setiap `session.playId` berubah. Saat audio habis, panggil
`markCompleted` lalu kirim `{ type: 'ended' }`. Saat pengguna stop, jangan kirim `ended`.

## Keputusan

- Logika murni di entry utama, akses file hanya di `/node`, supaya web bisa memakai paket yang sama.
- Metadata yang tidak diketahui dibiarkan kosong, tidak ditebak dari nomor atau ukuran file.
- Progres berupa objek polos; penyimpanan urusan host.
- Rencana integrasi: `docs/plan/listening.md`.
