import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CommandRegistry } from '@japanize/shared';
import { createMouseFilteredStdin, isWheelInput, wheelToArrows } from '../src/shared/lib/mouse.js';

test('options muncul sebagai saran argumen', () => {
  const registry = new CommandRegistry<null>();
  registry.register({ name: 'kalimat', summary: 's', handler: () => {}, options: () => [{ value: '-n', summary: 'n' }] });
  const paths = (input: string) => registry.suggest(null, input).map((c) => c.path.join(' '));
  assert.deepEqual(paths('/kalimat '), ['kalimat -n']);
  assert.deepEqual(paths('/kalimat 3 -'), ['kalimat 3 -n']);
});

test('report roda menjadi panah, klik tidak berubah', () => {
  assert.equal(wheelToArrows('\x1b[<64;1;1M\x1b[<65;1;1M\x1b[<66;1;1M\x1b[<67;1;1M'), '\x1b[A\x1b[B\x1b[D\x1b[C');
  assert.equal(wheelToArrows('\x1b[<0;1;1M'), '\x1b[<0;1;1M');
});

test('stdin: roda terbaca sebagai panah dan ditandai wheel; tombol asli tidak', () => {
  const chunks = ['\x1b[<64;5;5M', '\x1b[A'];
  const stdin = createMouseFilteredStdin({ read: () => chunks.shift() ?? null } as unknown as NodeJS.ReadStream);
  assert.equal(stdin.read(), '\x1b[A');
  assert.equal(isWheelInput(), true);
  assert.equal(stdin.read(), '\x1b[A');
  assert.equal(isWheelInput(), false);
});
