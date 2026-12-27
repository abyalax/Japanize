/**
 * Test for command palette "/" prefix handling
 * Verifies that the "/" prefix is automatically added and maintained
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bootTestApp } from './support/ink-harness.js';

async function boot(columns = 100) {
  return bootTestApp({ columns, homePrefix: 'japanize-palette-test-' });
}

test('command palette: "/" prefix can be typed on dashboard', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    // Should show hint (not suggestions yet)
    await t.instance.waitUntilRenderFlush();
    assert.match(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);

    // Type "/" - should show command suggestions (not hint)
    await t.press('/');
    assert.match(t.stdout.text, /\/[a-z]+/);

    // Type "words" - should show suggestions for /words
    await t.press('w');
    await t.press('o');
    await t.press('r');
    await t.press('d');
    await t.press('s');

    // Should show suggestions for /words
    assert.match(t.stdout.text, /words/);

    // Close with Esc
    await t.press('\u001b');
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
    await t.instance.waitUntilRenderFlush();

    // Type "/" then "lessons" to navigate to lessons screen
    await t.press('/');
    await t.press('l');
    await t.press('e');
    await t.press('s');
    await t.press('s');
    await t.press('o');
    await t.press('n');
    await t.press('s');

    // Verify suggestions are shown for /lessons
    assert.match(t.stdout.text, /lessons/);

    // Execute the command
    await t.press('\r');

    // Should navigate to lessons screen
    assert.match(t.stdout.text, /Pelajaran|Lesson/);
  } finally {
    t.cleanup();
  }
});

test('command palette: Enter melengkapi saran fuzzy teratas sebelum menjalankan command', async () => {
  const t = await boot();
  try {
    await t.press('/');
    await t.press('w');
    await t.press('o');
    await t.press('r');

    assert.match(t.stdout.text, /\/words/);
    await t.pressEnter();

    // Enter pertama hanya melengkapi input; command belum dijalankan.
    assert.match(t.stdout.text, /❯ \/words/);
    assert.match(t.stdout.text, /Langkah berikutnya/);

    await t.pressEnter();
    assert.match(t.stdout.text, /Kata|kosakata|pelajaran/i);
  } finally {
    t.cleanup();
  }
});

test('command palette: "/" prefix maintained for subcommands', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    await t.instance.waitUntilRenderFlush();

    // Type "/" then "set" (a command with subcommands)
    await t.press('/');
    await t.press('s');
    await t.press('e');
    await t.press('t');

    // Type space and subcommand
    await t.press(' ');
    await t.press('d');
    await t.press('a');
    await t.press('t');
    await t.press('a');
    await t.press('D');
    await t.press('i');
    await t.press('r');

    // Verify suggestions are shown for subcommands
    assert.match(t.stdout.text, /dataDir/);

    // Close with Esc
    await t.press('\u001b');
  } finally {
    t.cleanup();
  }
});

test('command palette: Esc clears command on dashboard', async () => {
  const t = await boot();
  try {
    // On dashboard, palette is always open without "/" prefix initially
    await t.instance.waitUntilRenderFlush();

    // Type "/" then something
    await t.press('/');
    await t.press('t');
    await t.press('e');
    await t.press('s');
    await t.press('t');

    // Press Esc - should clear the command
    await t.press('\u001b');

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
    assert.match(t.stdout.text, /Pelajaran|Lesson/);

    // Press "/" to open command palette
    await t.press('/');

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

    // Execute
    await t.press('\r');

    // Should navigate back to dashboard
    assert.match(t.stdout.text, /Langkah berikutnya/);
  } finally {
    t.cleanup();
  }
});
