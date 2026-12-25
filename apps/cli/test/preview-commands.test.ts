/** Perintah fitur yang belum diimplementasi: harus memberi info "segera hadir", bukan diam atau error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PREVIEW_COMMANDS, previewMessage } from '../src/command/commands/preview.js';
import { registry } from '../src/command/registry.js';
import type { CliCtx, Screen } from '../src/command/types.js';

function fakeCtx() {
  const logs: string[] = [];
  const screens: Screen[] = [];
  const ctx = {
    currentScreen: 'dashboard',
    log: (msg: string) => logs.push(msg),
    setScreen: (s: Screen) => screens.push(s),
  } as unknown as CliCtx;
  return { ctx, logs, screens };
}

test('setiap perintah preview terdaftar dan terlihat di palette', () => {
  for (const { name } of PREVIEW_COMMANDS) {
    const cmd = registry.get([name]);
    assert.ok(cmd, `/${name} terdaftar`);
    assert.ok(cmd.handler, `/${name} punya handler`);
  }
});

test('menjalankan perintah preview memberi info segera hadir dan membuka layarnya', async () => {
  for (const { name, title, screen } of PREVIEW_COMMANDS) {
    const { ctx, logs, screens } = fakeCtx();
    await registry.dispatch(ctx, `/${name}`);
    assert.deepEqual(logs, [previewMessage(title)]);
    assert.match(logs[0], /segera hadir/);
    assert.deepEqual(screens, [screen]);
  }
});

test('perintah yang sudah jalan tidak ikut berubah menjadi preview', async () => {
  const { ctx, logs } = fakeCtx();
  await registry.dispatch(ctx, '/version');
  assert.deepEqual(logs, ['japanize v0.1.0']);
});
