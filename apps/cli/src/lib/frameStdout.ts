/**
 * Non-destructive full-frame writes for Ink.
 *
 * Root cause this addresses (see test/render-stability.test.tsx):
 * RenderAppLayout's root box is exactly `stdout.rows` tall. Ink 5 treats every frame whose height is
 * `>= stdout.rows` as "too tall for incremental redraw" and, on EVERY commit, writes
 * `clearTerminal + frame` (ink.js onRender; that branch has no `output !== lastOutput` check).
 * `clearTerminal` is ESC[2J ESC[3J ESC[H on POSIX (erase screen AND scrollback) and ESC[2J ESC[0f on
 * Windows. The dashboard clock commits once per second, so an idle app wiped the whole terminal every
 * second; every keypress (e.g. moving the sidebar cursor) did the same.
 *
 * The frame geometry cannot simply be shortened: AnchoredPrompt / CookedTextInput / cursorAnchor compute
 * absolute rows on the assumption that the frame is bottom-aligned at `stdout.rows`. So the frame stays
 * as Ink produced it and only the destructive prefix is replaced by an in-place overwrite: cursor home,
 * then every row is erased (ESC[2K) and rewritten.
 *
 * Why ESC[2K before each row rather than ESC[K after it: when a row fills the last column (sidebar right
 * border, status bar corner) the cursor stays ON that cell in "pending wrap" state, and ESC[K / ESC[J
 * would erase the character that was just written.
 */

import { filterMouseModes } from './mouse.js';

const ESC = '\u001B';

/** `ansi-escapes` clearTerminal for POSIX and for Windows (what Ink writes). */
const CLEAR_TERMINAL_PREFIXES = [`${ESC}[2J${ESC}[3J${ESC}[H`, `${ESC}[2J${ESC}[0f`] as const;

/** Replace Ink's destructive "clear + frame" write by an in-place overwrite of the same frame. */
export function rewriteClearFrame(chunk: string): string {
  const prefix = CLEAR_TERMINAL_PREFIXES.find((candidate) => chunk.startsWith(candidate));
  if (!prefix) return chunk;
  const rows = chunk.slice(prefix.length).split('\n');
  return `${ESC}[H${rows.map((row) => `${ESC}[2K${row}`).join('\n')}`;
}

type WriteLike = { write: (chunk: unknown, ...rest: unknown[]) => boolean };

/**
 * Wrap a TTY stream for `render(..., { stdout })`. Everything (columns, rows, resize events, ...) is
 * forwarded untouched; only string writes that start with Ink's clear-terminal sequence are rewritten.
 * `write` is looked up on the target at call time, so later patches of `process.stdout.write`
 * (cursorAnchor, inputModeManager) still sit underneath this wrapper.
 */
export function createFrameStdout<T extends object>(stream: T): T {
  return new Proxy(stream, {
    get(target, prop) {
      if (prop === 'write') {
        return (chunk: unknown, ...rest: unknown[]): boolean =>
          (target as unknown as WriteLike).write(
            typeof chunk === 'string' ? filterMouseModes(rewriteClearFrame(chunk)) : chunk,
            ...rest,
          );
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
