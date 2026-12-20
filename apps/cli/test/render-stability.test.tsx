/**
 * Regression tests for the terminal rendering glitches around the right sidebar.
 *
 * Root causes covered (all reproduced with a fake TTY before the fix):
 *  1. The root frame is exactly `rows` tall, so Ink 5 wrote `ESC[2J ESC[3J ESC[H` + frame on EVERY commit.
 *     The dashboard clock commits every second, so an idle app wiped the terminal once per second.
 *  2. After a terminal resize Ink re-ran layout but React never re-rendered: the frame stayed 120 columns
 *     wide / 40 rows tall in a 70x24 terminal.
 *  3. The sidebar box had a fixed `height` (nominal estimate); on narrow terminals the header wraps, the
 *     parent shrinks and the sidebar lost its bottom border. Its text also wrapped, so the `height < 22`
 *     layout switch under-counted rows.
 */

import './support/forceInkRedraw.js'; // must stay first: see file header

import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { render } from 'ink';
import { App } from '../src/App.js';
import { SIDEBAR_GROUPED_MIN_HEIGHT } from '../src/components/RightSidebar.js';
import { displayWidth } from '../src/lib/cursorAnchor.js';
import { initContext } from '../src/lib/db.js';
import { createFrameStdout, rewriteClearFrame } from '../src/lib/frameStdout.js';
import { LOG_SLOT_LINES, STATUS_BAR_LINES } from '../src/lib/layout.js';

const ESC = '\u001B';
const CTRL_UP = `${ESC}[1;5A`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SAMPLE = resolve(import.meta.dirname, '../../../data/sample');

class FakeStdin extends EventEmitter {
  isTTY = true;
  private data: string | null = null;
  write(chunk: string): void {
    this.data = chunk;
    this.emit('readable');
    this.emit('data', chunk);
  }
  read(): string | null {
    const d = this.data;
    this.data = null;
    return d;
  }
  setEncoding(): void {}
  setRawMode(): void {}
  resume(): void {}
  pause(): void {}
  ref(): void {}
  unref(): void {}
}

class FakeStdout extends EventEmitter {
  isTTY = true;
  frames: string[] = [];
  constructor(
    public columns: number,
    public rows: number,
  ) {
    super();
  }
  write(chunk: string): boolean {
    this.frames.push(chunk);
    return true;
  }
  get last(): string {
    return this.frames[this.frames.length - 1] ?? '';
  }
}

interface BootOptions {
  columns: number;
  rows: number;
  /** debug:true = Ink writes each frame whole (deterministic); false = Ink's real terminal path */
  debug: boolean;
  /** wrap stdout exactly like src/index.tsx does in production */
  production?: boolean;
}

/** Boots <App>, then shows and focuses the sidebar the way the user does (Esc, Ctrl+Up). */
async function boot({ columns, rows, debug, production = false }: BootOptions) {
  const home = mkdtempSync(join(tmpdir(), 'japanize-stability-home-'));
  const data = mkdtempSync(join(tmpdir(), 'japanize-stability-data-'));
  const previousWelcome = process.env.JAPANIZE_WELCOME;
  process.env.JAPANIZE_WELCOME = 'off';
  for (const file of readdirSync(SAMPLE)) copyFileSync(join(SAMPLE, file), join(data, file));
  process.env.JAPANIZE_HOME = home;
  const app = initContext(data);
  const stdin = new FakeStdin();
  const fake = new FakeStdout(columns, rows);
  const stdout = production ? createFrameStdout(fake) : fake;
  const instance = render(<App app={app} />, {
    stdin: stdin as unknown as NodeJS.ReadStream,
    stdout: stdout as unknown as NodeJS.WriteStream,
    debug,
    exitOnCtrlC: false,
    patchConsole: false,
  });
  const press = async (text: string) => {
    stdin.write(text);
    await sleep(70);
  };
  await sleep(150);
  await press(ESC);
  await press(CTRL_UP);
  return {
    fake,
    press,
    lines: () => fake.last.split('\n'),
    cleanup: () => {
      instance.unmount();
      app.db.close();
      rmSync(home, { recursive: true, force: true });
      rmSync(data, { recursive: true, force: true });
      if (previousWelcome === undefined) delete process.env.JAPANIZE_WELCOME;
      else process.env.JAPANIZE_WELCOME = previousWelcome;
    },
  };
}

const wipes = (frames: string[]) => frames.filter((f) => f.includes(`${ESC}[2J`) || f.includes(`${ESC}[3J`)).length;

/** Row indexes of the sidebar's single-line border corners (nothing else on the dashboard uses them). */
function sidebarBorders(lines: string[]) {
  return { top: lines.findIndex((l) => l.includes('┌')), bottom: lines.findIndex((l) => l.includes('└')) };
}

// ---------------------------------------------------------------------------------------------------
// 1. Idle / interaction: no destructive clear
// ---------------------------------------------------------------------------------------------------

test('idle: with the sidebar visible, the dashboard clock never wipes the terminal', async () => {
  const t = await boot({ columns: 100, rows: 30, debug: false, production: true });
  try {
    const mark = t.fake.frames.length;
    await sleep(2400); // two+ clock ticks, no input at all
    const idle = t.fake.frames.slice(mark);
    assert.equal(wipes(idle), 0, `idle writes contained ESC[2J/ESC[3J: ${idle.length} writes`);

    // The clock itself must have driven the real redraw path. Avoid a sidebar keypress here: sidebar
    // keyboard focus is not available yet, so that input does not reliably produce a complete frame.
    assert.ok(idle.length >= 1, 'clock ticks must produce terminal writes');
  } finally {
    t.cleanup();
  }
});

test('rewriteClearFrame: destructive clear becomes an in-place overwrite (POSIX and Windows variants)', () => {
  for (const clear of [`${ESC}[2J${ESC}[3J${ESC}[H`, `${ESC}[2J${ESC}[0f`]) {
    assert.equal(rewriteClearFrame(`${clear}row1\nrow2\nrow3`), `${ESC}[H${ESC}[2Krow1\n${ESC}[2Krow2\n${ESC}[2Krow3`);
  }
});

test('rewriteClearFrame: other writes pass through untouched', () => {
  for (const chunk of ['', 'plain text\n', `${ESC}[2Khello\n`, `${ESC}[?25h`, `x${ESC}[2J${ESC}[3J${ESC}[H`]) {
    assert.equal(rewriteClearFrame(chunk), chunk);
  }
});

test('rewriteClearFrame: never erases to end of line/screen after a row (would eat the last column)', () => {
  const out = rewriteClearFrame(`${ESC}[2J${ESC}[3J${ESC}[Hrow1\nrow2`);
  assert.doesNotMatch(out, new RegExp(`${ESC}\\[(?:[01]?K|[01]?J|[23]J)`));
});

test('createFrameStdout: forwards size and events, rewrites only clear frames, honours later write patches', () => {
  const fake = new FakeStdout(80, 24);
  const wrapped = createFrameStdout(fake);
  assert.equal(wrapped.columns, 80);
  assert.equal(wrapped.rows, 24);
  fake.columns = 60;
  assert.equal(wrapped.columns, 60, 'size must be read live, not copied');

  let resizes = 0;
  wrapped.on('resize', () => {
    resizes += 1;
  });
  fake.emit('resize');
  assert.equal(resizes, 1);

  wrapped.write(`${ESC}[2J${ESC}[3J${ESC}[Hx`);
  assert.equal(fake.last, `${ESC}[H${ESC}[2Kx`);
  wrapped.write('plain');
  assert.equal(fake.last, 'plain');

  // cursorAnchor / inputModeManager replace process.stdout.write AFTER Ink was given the stream
  const seen: string[] = [];
  fake.write = (chunk: string) => {
    seen.push(chunk);
    return true;
  };
  wrapped.write(`${ESC}[2J${ESC}[0fy`);
  assert.deepEqual(seen, [`${ESC}[H${ESC}[2Ky`]);
});

// ---------------------------------------------------------------------------------------------------
// 2. Geometry: the frame always fits the terminal and the sidebar keeps both borders
// ---------------------------------------------------------------------------------------------------

const SIZES: [columns: number, rows: number][] = [
  [40, 24], // narrowest sidebar (14); header wraps
  [49, 30],
  [50, 34], // sidebar 19 + header wrap
  [60, 40],
  [72, 34], // first width with the full 25-column sidebar
  [100, 24],
  [100, 34],
  [120, 30],
];

for (const [columns, rows] of SIZES) {
  test(`geometry ${columns}x${rows}: frame fits the terminal and the sidebar keeps its borders`, async () => {
    const t = await boot({ columns, rows, debug: true });
    try {
      const lines = t.lines();
      assert.ok(lines.length <= rows, `frame has ${lines.length} lines, terminal has ${rows}`);
      const tooWide = lines.filter((line) => displayWidth(line) > columns);
      assert.equal(tooWide.length, 0, `lines wider than ${columns} columns:\n${tooWide.join('\n')}`);

      const { top, bottom } = sidebarBorders(lines);
      assert.ok(top >= 0, 'sidebar top border missing');
      assert.ok(bottom > top, 'sidebar bottom border missing (box taller than the space its parent gave it)');
      assert.ok(
        bottom < rows - STATUS_BAR_LINES - LOG_SLOT_LINES,
        `sidebar bottom border (row ${bottom}) leaked into the log/status area`,
      );
    } finally {
      t.cleanup();
    }
  });
}

for (const columns of [60, 100]) {
  test(`sidebar row budget at ${columns} columns: grouped layout appears exactly when it fits, flat list otherwise`, async () => {
    // content height = rows - 12 (header 7 + log slot 2 + status bar 3)
    const justBelow = SIDEBAR_GROUPED_MIN_HEIGHT - 1 + 12;
    for (const rows of [justBelow, justBelow + 1]) {
      const t = await boot({ columns, rows, debug: true });
      try {
        const text = t.fake.last;
        const grouped = rows - 12 >= SIDEBAR_GROUPED_MIN_HEIGHT;
        if (grouped) {
          assert.match(text, /Navigation/);
          assert.match(text, /↑↓ select/, 'footer hint clipped although the grouped layout was chosen');
          assert.match(text, /Ctrl\+↑/, 'last footer line clipped although the grouped layout was chosen');
          // Original bug: wrapped lines overwrote group headings and left stray characters ("Kanjig").
          for (const heading of ['Main', 'Learning', 'Preferences']) assert.match(text, new RegExp(`│ ${heading}\\s+│`));
          assert.doesNotMatch(text, /Kanjig|Settingss/);
        } else {
          assert.doesNotMatch(text, /Navigation/);
          assert.match(text, /Help/, 'flat list must show all 9 items');
        }
        assert.ok(sidebarBorders(t.lines()).bottom > 0, 'bottom border missing');
      } finally {
        t.cleanup();
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------------
// 3. Resize
// ---------------------------------------------------------------------------------------------------

test('resize: layout is recomputed for the new terminal size, not left at the old one', async () => {
  const t = await boot({ columns: 120, rows: 40, debug: true });
  try {
    assert.equal(t.lines().length, 40);
    t.fake.columns = 70;
    t.fake.rows = 24;
    t.fake.emit('resize');
    await sleep(200);

    const lines = t.lines();
    assert.ok(lines.length <= 24, `frame still has ${lines.length} lines in a 24-row terminal`);
    const widest = Math.max(...lines.map((l) => displayWidth(l)));
    assert.ok(widest <= 70, `frame still ${widest} columns wide in a 70-column terminal`);
    const { top, bottom } = sidebarBorders(lines);
    assert.ok(top >= 0 && bottom > top, 'sidebar must be fully drawn after the resize');

    // and back up again
    t.fake.columns = 120;
    t.fake.rows = 40;
    t.fake.emit('resize');
    await sleep(200);
    assert.equal(t.lines().length, 40);
    assert.equal(Math.max(...t.lines().map((l) => displayWidth(l))), 120);
  } finally {
    t.cleanup();
  }
});
