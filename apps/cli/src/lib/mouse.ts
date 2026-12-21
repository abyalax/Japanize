/**
 * Mouse reporting helpers.
 *
 * ink-mouse turns on xterm tracking, so the terminal writes SGR reports (ESC [ < b ; x ; y M|m) to stdin.
 * Ink's useInput and ink-text-input would read them as typed text, so reports are stripped before Ink
 * sees them. ink-mouse itself still gets them through the stream's 'data' event.
 */

/** Press/release reports only (SGR). Motion (1003) and drag (1002) floods stdin and is not needed for clicks. */
export const MOUSE_CLICK_ONLY = '\x1b[?1000h\x1b[?1002l\x1b[?1003l\x1b[?1006h';
export const MOUSE_OFF = '\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l';

const MOUSE_REPORT = /\x1b?\[<\d{1,3};\d{1,4};\d{1,4}[Mm]/g;

let reporting = false;

/**
 * Applied to every string written through Ink's stdout. ink-mouse always requests button, drag and motion
 * tracking in one write; drag (1002) and motion (1003) are dropped here, so only clicks are ever reported.
 * Also records whether tracking is on, so cooked mode knows to pause and resume it.
 */
export function filterMouseModes(chunk: string): string {
  if (chunk.includes('\x1b[?1000h')) reporting = true;
  if (chunk.includes('\x1b[?1000l')) reporting = false;
  return chunk.replaceAll('\x1b[?1002h', '').replaceAll('\x1b[?1003h', '');
}

export function isMouseReporting(): boolean {
  return reporting;
}

export function stripMouseReports(text: string): string {
  return text.replace(MOUSE_REPORT, '');
}

/** Proxy of stdin whose read() never returns mouse reports. Pass it to Ink's render({ stdin }). */
export function createMouseFilteredStdin(stdin: NodeJS.ReadStream): NodeJS.ReadStream {
  return new Proxy(stdin, {
    get(target, prop) {
      if (prop === 'read') {
        return (size?: number) => {
          for (;;) {
            const chunk = target.read(size) as string | Buffer | null;
            if (chunk === null) return null;
            const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
            const clean = stripMouseReports(text);
            if (clean === text) return chunk;
            // A chunk made only of reports is dropped so Ink never receives an empty input.
            if (clean.length > 0) return clean;
          }
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
