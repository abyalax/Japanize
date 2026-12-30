/**
 * Mouse reporting helpers.
 *
 * ink-mouse turns on xterm tracking, so the terminal writes SGR reports (ESC [ < b ; x ; y M|m) to stdin.
 * Ink's useInput and ink-text-input would read them as typed text, so reports are stripped before Ink
 * sees them. ink-mouse's 'data' listeners get whole reports only, even when one arrives split across chunks.
 */

import { EventEmitter } from 'node:events';

/** Click and drag reports (SGR). Motion tracking (1003) stays disabled to avoid flooding stdin. */
export const MOUSE_INTERACTIVE = '\x1b[?1000h\x1b[?1002h\x1b[?1003l\x1b[?1006h';
export const MOUSE_OFF = '\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l';

const MOUSE_REPORT = /\x1b?\[<\d{1,3};\d{1,4};\d{1,4}[Mm]/g;
const DELETE_SEQUENCE = '\x1b[3~';
/** Tail that may be the start of a report: ESC, ESC[ or ESC[<digits;... */
const PARTIAL_REPORT = /\x1b(?:\[(?:<[\d;]{0,14})?)?$/;
/** How long a partial tail waits for the rest before it is handed to Ink. ESC and ESC[ may be real keys. */
const KEY_TIMEOUT_MS = 50;
/** ESC[< can only be a mouse report, so it can safely wait longer. */
const REPORT_TIMEOUT_MS = 1000;

let reporting = false;
let wheel = false;

/** true bila tombol panah yang sedang diproses berasal dari roda mouse / touchpad. */
export function isWheelInput(): boolean {
  return wheel;
}

/** Ubah report roda (tombol SGR 64-67) menjadi panah atas/bawah/kiri/kanan. Shift + roda = horizontal. */
export function wheelToArrows(text: string): string {
  return text.replace(/\x1b\[<(\d{1,3});\d{1,4};\d{1,4}M/g, (report, code: string) => {
    const button = Number(code);
    if ((button & 64) === 0) return report;
    const direction = (button & 3) + (button & 4 && (button & 3) < 2 ? 2 : 0);
    return `\x1b[${['A', 'B', 'D', 'C'][direction]}`;
  });
}

/**
 * Applied to every string written through Ink's stdout. ink-mouse requests button, drag and motion
 * tracking in one write; motion (1003) is dropped while click and drag (1002) remain enabled.
 * Also records whether tracking is on, so cooked mode knows to pause and resume it.
 */
export function filterMouseModes(chunk: string): string {
  if (chunk.includes('\x1b[?1000h')) reporting = true;
  if (chunk.includes('\x1b[?1000l')) reporting = false;
  return chunk.replaceAll('\x1b[?1003h', '');
}

export function isMouseReporting(): boolean {
  return reporting;
}

export function stripMouseReports(text: string): string {
  return text.replace(MOUSE_REPORT, '');
}

/**
 * Proxy of stdin for Ink's render({ stdin }). read() never returns mouse reports; a report cut in half is
 * held until the rest arrives. 'data' listeners (ink-mouse) receive each complete report, in order.
 */
export function createMouseFilteredStdin(stdin: NodeJS.ReadStream): NodeJS.ReadStream {
  const reports = new EventEmitter();
  let held = '';
  let expired = false;
  let timer: NodeJS.Timeout | undefined;

  const read = (size?: number): string | null => {
    for (;;) {
      const chunk = stdin.read(size) as string | Buffer | null;
      if (chunk === null) {
        if (!expired) return null;
        const rest = held;
        held = '';
        expired = false;
        return rest || null;
      }
      clearTimeout(timer);
      expired = false;
      const text = held + chunk.toString();
      for (const report of text.match(MOUSE_REPORT) ?? []) reports.emit('data', report);
      const clean = stripMouseReports(wheelToArrows(text));
      wheel = clean !== stripMouseReports(text) && stripMouseReports(text) === '';
      held = PARTIAL_REPORT.exec(clean)?.[0] ?? '';
      for (let length = 1; length < DELETE_SEQUENCE.length; length++) {
        const prefix = DELETE_SEQUENCE.slice(0, length);
        if (clean.endsWith(prefix) && prefix.length > held.length) held = prefix;
      }
      if (held) {
        timer = setTimeout(
          () => {
            expired = true;
            stdin.emit('readable');
          },
          held.startsWith('\x1b[<') ? REPORT_TIMEOUT_MS : KEY_TIMEOUT_MS,
        );
        timer.unref();
      }
      const out = clean.slice(0, clean.length - held.length).replaceAll(DELETE_SEQUENCE, '\x04');
      // A chunk made only of reports is dropped so Ink never receives an empty input.
      if (out) return out;
    }
  };

  const proxy: NodeJS.ReadStream = new Proxy(stdin, {
    get(target, prop) {
      if (prop === 'read') return read;
      if (prop === 'on' || prop === 'off') {
        return (event: string, listener: (...args: unknown[]) => void) => {
          (event === 'data' ? reports : target)[prop](event, listener);
          return proxy;
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  return proxy;
}
