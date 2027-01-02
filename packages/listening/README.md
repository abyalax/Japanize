# @japanize/listening

Core latihan listening untuk CLI dan web. Tidak berisi file audio dan tidak memutar suara sendiri: host yang memutar.

## Data

- Audio ada di folder milik pengguna (jangan di-commit, materi berhak cipta).
- Nama file: `minna_shokyu_<buku>_<nomor>.{mp3,wav,ogg,m4a}`, boleh di dalam subfolder.
- Daftar 87 file yang ada sekarang: `apps/cli/docs/audio/README.md`.
- Pelajaran/bagian dibaca dari judul di transkrip `<id>.kanji.txt` (`第N課 会話/問題`); `listening.json` menimpanya.
- Folder di repo ini: `JAPANIZE_LISTENING="notes/Minna no Nihongo 1/Listening"`.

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

## Soal pemahaman

`questions` di `listening.json`: pernyataan ○/× (`{ "text": "...", "answer": true }`). Kunci disusun dari transkrip,
belum dicek dengar. Tekan `k` di CLI, atau tombol "Soal pemahaman" di web.

## API

| Entry                      | Ekspor                                                                                                                                       |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `@japanize/listening`      | `parseManifest`, `buildCatalog`, `filterTracks`, `manifestTemplate`, `createSession`, `reduce`, `currentTrack`, `markCompleted`, `summarize`, `deriveMeta`, `buildLibrary` |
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
- Audio hanya ditandai didengar bila diputar sampai habis.
- Progres berupa objek polos; penyimpanan urusan host.
