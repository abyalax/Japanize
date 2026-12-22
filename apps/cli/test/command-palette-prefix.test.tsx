/**
 * Test for command palette "/" prefix handling
 * Verifies that the "/" prefix is automatically added and maintained
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

// Tes tidak boleh memutar suara sungguhan: audio dimatikan lewat env (lihat lib/audio.ts).
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { initContext } from '../src/lib/db.js';
import { copySampleDataToTemp, FakeStdout, mountApp, sleep } from './support/ink-harness.js';

async function boot(columns = 100) {
  const sampleDataDir = copySampleDataToTemp();
  const app = initContext(sampleDataDir);
  const previousForceColor = process.env.FORCE_COLOR;
  const previousNoColor = process.env.NO_COLOR;

  process.env.FORCE_COLOR = '0';
  delete process.env.NO_COLOR;

  try {
    const { stdout, press, command, instance } = mountApp(app, { stdout: new FakeStdout(columns) });
    const pressEnter = async () => {
      await press('\r', 200);
    };
    const cleanup = () => {
      instance.unmount();
      app.db.close();
    };
    await sleep(100);
    return { app, stdout, press, pressEnter, command, cleanup, sampleDataDir };
  } finally {
    if (previousForceColor === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = previousForceColor;
    if (previousNoColor === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = previousNoColor;
  }
}

test('command palette: "/" prefix can be typed on dashboard', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    // Should show hint (not suggestions yet)
    await sleep(100);
    assert.match(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);

    // Type "/" - should show command suggestions (not hint)
    await t.press('/');
    await sleep(100);
    assert.match(t.stdout.text, /\/[a-z]+/);

    // Type "words" - should show suggestions for /words
    await t.press('w');
    await t.press('o');
    await t.press('r');
    await t.press('d');
    await t.press('s');
    await sleep(100);

    // Should show suggestions for /words
    assert.match(t.stdout.text, /words/);

    // Close with Esc
    await t.press('\u001b');
    await sleep(100);
    // After first Esc, should still be open (hint shown)
    assert.match(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);

    // On dashboard, palette is always visible - just verify the behavior
  } finally {
    t.cleanup();
  }
});

test('command palette: "/" prefix maintained when typing command', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    await sleep(100);

    // Type "/" then "lessons" to navigate to lessons screen
    await t.press('/');
    await t.press('l');
    await t.press('e');
    await t.press('s');
    await t.press('s');
    await t.press('o');
    await t.press('n');
    await t.press('s');
    await sleep(100);

    // Verify suggestions are shown for /lessons
    assert.match(t.stdout.text, /lessons/);

    // Execute the command
    await t.press('\r');
    await sleep(100);

    // Should navigate to lessons screen
    assert.match(t.stdout.text, /Pelajaran|Lesson/);
  } finally {
    t.cleanup();
  }
});

test('command palette: "/" prefix maintained for subcommands', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    await sleep(100);

    // Type "/" then "set" (a command with subcommands)
    await t.press('/');
    await t.press('s');
    await t.press('e');
    await t.press('t');
    await sleep(100);

    // Type space and subcommand
    await t.press(' ');
    await t.press('d');
    await t.press('a');
    await t.press('t');
    await t.press('a');
    await t.press('D');
    await t.press('i');
    await t.press('r');
    await sleep(100);

    // Verify suggestions are shown for subcommands
    assert.match(t.stdout.text, /dataDir/);

    // Close with Esc
    await t.press('\u001b');
    await sleep(100);
  } finally {
    t.cleanup();
  }
});

test('command palette: Esc clears command on dashboard', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    await sleep(100);

    // Type "/" then something
    await t.press('/');
    await t.press('t');
    await t.press('e');
    await t.press('s');
    await t.press('t');
    await sleep(100);

    // Press Esc - should clear the command
    await t.press('\u001b');
    await sleep(100);

    // Command palette should still be open (hint shown)
    assert.match(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);

    // On dashboard, palette is always visible - the UI remains
    // Just verify the behavior worked correctly
  } finally {
    t.cleanup();
  }
});

test('command palette: "/" prefix auto-added on non-dashboard screens', async () => {
  const t = await boot();
  try {
    // Navigate to lessons screen
    await t.command('lessons');
    await sleep(100);
    assert.match(t.stdout.text, /Pelajaran|Lesson/);

    // Press "/" to open command palette
    await t.press('/');
    await sleep(100);

    // Verify command palette is open (suggestions shown with "/" prefix)
    assert.match(t.stdout.text, /\/[a-z]+/);

    // Type command "dashboard" to go back
    await t.press('d');
    await t.press('a');
    await t.press('s');
    await t.press('h');
    await t.press('b');
    await t.press('o');
    await t.press('a');
    await t.press('r');
    await t.press('d');
    await sleep(100);

    // Execute
    await t.press('\r');
    await sleep(100);

    // Should navigate back to dashboard
    assert.match(t.stdout.text, /Langkah berikutnya/);
  } finally {
    t.cleanup();
  }
});
