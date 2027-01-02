/**
 * Uji manual pemutar listening di mesin lokal (terutama Windows tanpa ffmpeg).
 *
 *   npx tsx scripts/smoke-listening-audio.ts "C:\path\to\minna_shokyu_1_001.mp3"
 *
 * Memakai ListeningPlayer yang sama dengan CLI, dengan proses nyata.
 * Diharapkan: audio berbunyi sampai habis lalu muncul "selesai"; bila ffmpeg tidak ada di Windows,
 * pemutaran lewat PowerShell. Tekan Ctrl+C untuk menguji stop (tidak boleh muncul "selesai").
 */
import { basename, dirname } from 'node:path';
import { ListeningPlayer } from '../src/shared/lib/listeningPlayer.js';

const file = process.argv[2];
if (!file) {
  console.error('Pakai: tsx scripts/smoke-listening-audio.ts <file audio>');
  process.exit(1);
}

const player = new ListeningPlayer({ dir: dirname(file) });
const started = Date.now();
player.play(
  { id: 'smoke', book: 1, number: 0, file: basename(file) },
  {
    onEnded: () => console.log(`selesai setelah ${((Date.now() - started) / 1000).toFixed(1)} detik`),
    onError: (msg) => console.log(`gagal: ${msg}`),
  },
);
process.on('SIGINT', () => {
  player.stop();
  console.log('dihentikan (tidak ada pesan selesai)');
  process.exit(0);
});
