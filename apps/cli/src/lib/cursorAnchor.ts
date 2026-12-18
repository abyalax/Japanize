/**
 * Kursor asli terminal untuk input IME di raw mode (Ink).
 *
 * Preview composition IME (Windows) muncul di posisi kursor asli terminal. Ink menyembunyikan
 * kursor dan frame terakhirnya berakhir di pojok kanan bawah, jadi preview tampil di sana.
 *
 * Solusi: setiap frame Ink ditulis dari baris 1 kolom 1 lalu diakhiri dengan memarkir kursor
 * di sel input (dan menampilkannya). Frame berikutnya dimulai dari pojok kiri bawah, seperti
 * yang diharapkan log-update Ink, supaya penghapusan baris tetap benar.
 *
 * Dikendalikan lewat owner (useId) agar unmount prompt lama tidak menghapus anchor prompt baru.
 */

import { stdout as stdoutStream } from 'node:process';
import { inputModeManager } from './inputModeManager.js';

export interface CursorAnchor {
  row: number; // 1-based dari atas
  col: number; // 1-based dari kiri
}

let owner: string | null = null;
let anchor: CursorAnchor | null = null;
let installed = false;

function install(): void {
  if (installed) return;
  installed = true;
  const out = stdoutStream as unknown as { write: (...args: unknown[]) => boolean; rows?: number };
  const original = out.write;
  out.write = function patchedWrite(chunk: unknown, ...rest: unknown[]): boolean {
    const a = anchor;
    if (!a || inputModeManager.isCookedMode) {
      return original.call(stdoutStream, chunk, ...rest);
    }
    const rows = out.rows ?? 24;
    return original.call(stdoutStream, `\x1b[${rows};1H${String(chunk)}\x1b[${a.row};${a.col}H\x1b[?25h`);
  };
}

/** Set anchor milik owner. Dipanggil saat render, supaya frame yang sedang ditulis sudah memakainya. */
export function setCursorAnchor(ownerId: string, next: CursorAnchor): void {
  install();
  owner = ownerId;
  anchor = next;
}

/** Hapus anchor hanya bila owner-nya masih sama (prompt baru yang mengambil alih tidak ikut terhapus). */
export function clearCursorAnchor(ownerId: string): void {
  if (owner !== ownerId) return;
  owner = null;
  anchor = null;
  (stdoutStream as unknown as { write: (s: string) => boolean }).write('\x1b[?25l');
}

/** Lebar tampilan (kolom terminal). CJK/kana/hangul dihitung 2, kombinasi dihitung 0. */
export function displayWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0x200b || (cp >= 0x0300 && cp <= 0x036f)) continue;
    width += isWide(cp) ? 2 : 1;
  }
  return width;
}

function isWide(cp: number): boolean {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf && cp !== 0x303f) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  );
}
