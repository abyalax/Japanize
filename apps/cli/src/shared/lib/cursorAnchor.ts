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
import type { DOMElement } from 'ink';
import { inputModeManager } from './inputModeManager.js';

export interface CursorAnchor {
  row: number; // 1-based dari atas
  col: number; // 1-based dari kiri
}

/** null = sel input sedang tidak terlihat (mis. tergulung keluar viewport). */
export type AnchorResolver = () => CursorAnchor | null;

type Write = (...args: unknown[]) => boolean;

let owner: string | null = null;
let resolver: AnchorResolver | null = null;
let original: Write | null = null;

const moveTo = (a: CursorAnchor) => `\x1b[${a.row};${a.col}H\x1b[?25h`;

function install(): void {
  // tanpa TTY (pipe, test runner) tidak ada kursor untuk diparkir
  if (original || !stdoutStream.isTTY) return;
  const out = stdoutStream as unknown as { write: Write; rows?: number };
  const write = out.write;
  original = write;
  // Ink menampilkan kursor SEBELUM membongkar komponen saat keluar; pastikan terminal tidak tertinggal tanpa kursor.
  process.once('exit', () => write.call(stdoutStream, '\x1b[?25h'));
  out.write = function patchedWrite(chunk: unknown, ...rest: unknown[]): boolean {
    // Hanya frame teks: Buffer (mis. IPC test runner) diteruskan apa adanya.
    if (!resolver || inputModeManager.isCookedMode || typeof chunk !== 'string') {
      return write.call(stdoutStream, chunk, ...rest);
    }
    const rows = out.rows ?? 24;
    const anchor = resolver();
    const after = anchor ? moveTo(anchor) : '\x1b[?25l';
    return write.call(stdoutStream, `\x1b[${rows};1H${chunk}${after}`, ...rest);
  };
}

/** Set anchor milik owner. Posisi dihitung saat frame ditulis, sesudah layout Ink selesai. */
export function setCursorAnchor(ownerId: string, resolve: AnchorResolver): void {
  install();
  owner = ownerId;
  resolver = resolve;
}

export function currentCursorAnchor(): CursorAnchor | null {
  return resolver?.() ?? null;
}

/** Parkir kursor sekarang: frame pertama ditulis sebelum ref terpasang. */
export function parkCursor(): void {
  const anchor = currentCursorAnchor();
  if (!anchor || !original || !stdoutStream.isTTY || inputModeManager.isCookedMode) return;
  original.call(stdoutStream, moveTo(anchor));
}

/**
 * Hapus anchor hanya bila owner-nya masih sama (prompt baru yang mengambil alih tidak ikut terhapus).
 * Kursor disembunyikan lagi: itu keadaan normal Ink, dan Ink hanya menyembunyikannya sekali, jadi kursor
 * yang ditampilkan di sini akan berkedip selamanya di pojok kanan bawah.
 */
export function clearCursorAnchor(ownerId: string): void {
  if (owner !== ownerId) return;
  owner = null;
  resolver = null;
  if (original && stdoutStream.isTTY) stdoutStream.write('\x1b[?25l');
}

/** Posisi 1-based sebuah node di layar (frame mulai di baris 1), atau null bila terpotong viewport. */
export function measureOrigin(node: DOMElement | null): CursorAnchor | null {
  if (!node?.yogaNode) return null;
  const chain: DOMElement[] = [];
  for (let current: DOMElement | undefined = node; current; current = current.parentNode) chain.unshift(current);
  let top = 0;
  let left = 0;
  const clips: [from: number, to: number][] = [];
  for (const current of chain) {
    top += current.yogaNode?.getComputedTop() ?? 0;
    left += current.yogaNode?.getComputedLeft() ?? 0;
    const hidden = current.style.overflow === 'hidden' || current.style.overflowY === 'hidden';
    if (hidden && current !== node) clips.push([top, top + (current.yogaNode?.getComputedHeight() ?? 0)]);
  }
  if (clips.some(([from, to]) => top < from || top >= to)) return null;
  return { row: top + 1, col: left + 1 };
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
