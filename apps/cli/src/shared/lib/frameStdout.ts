/**
 * Non-destructive full-frame writes for Ink.
 *
 * Root cause this addresses (see test/render-stability.test.tsx):
 * AppShell's root box is exactly `stdout.rows` tall. Ink 5 treats every frame whose height is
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

let lastFrameLines: string[] = [];

/** Plain text from the most recently rendered full Ink frame, for command history. */
export function getLastFrameLines(): string[] {
  return [...lastFrameLines];
}

function captureFrame(chunk: string, prefix: string): void {
  lastFrameLines = chunk
    .slice(prefix.length)
    .replace(/\u001B\][^\u0007]*(?:\u0007|\u001B\\)/g, '')
    .replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '')
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+$/, ''));
}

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
        return (chunk: unknown, ...rest: unknown[]): boolean => {
          const textChunk =
            typeof chunk === 'string'
              ? chunk
              : Buffer.isBuffer(chunk)
                ? chunk.toString()
                : chunk instanceof Uint8Array
                  ? Buffer.from(chunk).toString()
                  : null;
          if (textChunk !== null) {
            const prefix = CLEAR_TERMINAL_PREFIXES.find((candidate) => textChunk.startsWith(candidate));
            if (prefix) captureFrame(textChunk, prefix);
            const output = typeof chunk === 'string' ? filterMouseModes(rewriteClearFrame(textChunk)) : chunk;
            return (target as unknown as WriteLike).write(output, ...rest);
          }
          return (target as unknown as WriteLike).write(chunk, ...rest);
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
