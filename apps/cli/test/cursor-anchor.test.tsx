/**
 * Issue: di Home kursor berkedip di pojok kanan bawah. Kursor asli harus diparkir di input, dan
 * disembunyikan lagi (bukan ditampilkan) saat input hilang.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearCursorAnchor, setCursorAnchor } from '../src/shared/lib/cursorAnchor';

test('frame diakhiri kursor di sel input; input hilang = kursor disembunyikan', () => {
  const out = process.stdout;
  const originalWrite = out.write;
  const originalTty = out.isTTY;
  const written: string[] = [];
  out.isTTY = true;
  out.write = ((chunk: unknown) => {
    if (typeof chunk !== 'string') return originalWrite.call(out, chunk as Uint8Array);
    written.push(chunk);
    return true;
  }) as typeof out.write;
  try {
    setCursorAnchor('a', () => ({ row: 3, col: 7 }));
    out.write('frame');
    clearCursorAnchor('owner-lain');
    clearCursorAnchor('a');
    assert.match(written[0], /frame\u001b\[3;7H\u001b\[\?25h$/);
    assert.deepEqual(written.slice(1), ['\u001b[?25l']);
  } finally {
    out.write = originalWrite;
    out.isTTY = originalTty;
  }
});
