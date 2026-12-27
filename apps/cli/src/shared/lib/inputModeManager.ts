/**
 * InputModeManager — pindah dari raw mode Ink ke cooked mode (readline) untuk input IME Jepang.
 *
 * Masalah yang diselesaikan (lihat docs/hybrid-input-architecture.md):
 * - Composition IME di Windows hanya tampil di cooked mode; di raw mode tidak ada preview.
 *
 * Yang dijaga di sini:
 * - Posisi kursor terminal di-set ke sel input (lihat lib/layout.ts) SEBELUM readline mulai.
 * - Selama cooked mode, output Ink DITAHAN. Tanpa ini Ink menggambar ulang frame lalu
 *   memindahkan kursor ke bawah layar, sehingga kursor IME tidak lagi di sel input.
 * - readline menulis lewat jalur asli (tidak ditahan). Saat kembali ke raw mode, frame Ink
 *   terakhir diputar ulang agar layar sama dengan state Ink.
 * - Mode raw dipulihkan di finally; forceRestoreRawMode() untuk pemulihan darurat.
 */

import { stdin as stdinStream, stdout as stdoutStream } from 'node:process';
import { createInterface, emitKeypressEvents, type Interface as ReadlineInterface } from 'node:readline';
import { isMouseReporting, MOUSE_INTERACTIVE, MOUSE_OFF } from './mouse.js';

export type InputMode = 'raw' | 'cooked';

export interface CookedInputOptions {
  prompt?: string;
  /** posisi (1-based, dari kiri-atas) tempat kursor diparkir saat cooked mode aktif */
  cursorPosition?: { row: number; col: number };
  /** true bila cursorPosition harus dipakai */
  useCursorHandoff?: boolean;
}

type WriteFn = (chunk: unknown, ...rest: unknown[]) => boolean;

class InputModeManager {
  private mode: InputMode = 'raw';
  private readline: ReadlineInterface | null = null;
  private stdinWasRaw = false;
  private originalWrite: WriteFn | null = null;
  /** frame Ink terakhir yang ditahan selama cooked mode */
  private heldFrame: string | null = null;
  private transition: Promise<void> = Promise.resolve();
  private onEscapeHandler: (() => void) | null = null;

  get isCookedMode(): boolean {
    return this.mode === 'cooked';
  }

  getActiveReadline(): ReadlineInterface | null {
    return this.readline;
  }

  /** Set handler untuk tombol Esc saat cooked mode */
  setEscapeHandler(handler: (() => void) | null): void {
    this.onEscapeHandler = handler;
  }

  /**
   * Masuk cooked mode. Mengembalikan fungsi restore yang aman dipanggil berkali-kali.
   * Panggilan kedua saat sudah cooked mode mengembalikan no-op (pemilik pertama yang restore).
   */
  enterCookedMode(options: CookedInputOptions = {}): Promise<() => Promise<void>> {
    const run = this.transition.then(() => this.doEnter(options));
    this.transition = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async doEnter(options: CookedInputOptions): Promise<() => Promise<void>> {
    if (this.mode === 'cooked') return async () => {};

    const out = stdoutStream as unknown as { write: WriteFn; isRaw?: boolean; setRawMode?: (b: boolean) => void };
    this.stdinWasRaw = Boolean((stdinStream as unknown as { isRaw?: boolean }).isRaw);

    // 1. Tahan output Ink; simpan jalur tulis asli untuk readline dan penempatan kursor.
    this.originalWrite = out.write;
    this.heldFrame = null;
    const original = this.originalWrite;
    out.write = (chunk: unknown) => {
      this.heldFrame = String(chunk);
      return true;
    };
    const rawWrite = (s: string) => original.call(stdoutStream, s);

    try {
      // 2. Kursor ke sel input, bersihkan baris itu.
      if (options.useCursorHandoff && options.cursorPosition) {
        const { row, col } = options.cursorPosition;
        rawWrite(`\x1b[${row};${col}H\x1b[K`);
      }

      // 3. Enable keypress events before disabling raw mode
      // emitKeypressEvents needs to be called while the stream is in raw mode
      if (this.stdinWasRaw) {
        emitKeypressEvents(stdinStream);
      }

      // 4. Matikan raw mode Ink (setelah emitKeypressEvents)
      if (this.stdinWasRaw) (stdinStream as unknown as { setRawMode: (b: boolean) => void }).setRawMode(false);

      // Mouse reports would be echoed into the readline line; pause tracking while cooked mode is active.
      rawWrite(MOUSE_OFF);

      // 5. readline menulis lewat jalur asli (Object.create mempertahankan columns/on/off dari stdout).
      const readlineOutput = Object.create(stdoutStream) as NodeJS.WriteStream;
      readlineOutput.write = ((s: string) => rawWrite(s)) as NodeJS.WriteStream['write'];

      this.readline = createInterface({
        input: stdinStream,
        output: readlineOutput,
        prompt: options.prompt ?? '',
        terminal: true,
      });
      this.mode = 'cooked';
      if (options.prompt) this.readline.prompt();

      // Tambahkan listener untuk tombol Esc (escape sequence)
      const onKeypress = (_str: string, key: { name?: string; sequence?: string }) => {
        if (key.sequence === '\x1b' || key.name === 'escape') {
          this.onEscapeHandler?.();
        }
      };
      stdinStream.on('keypress', onKeypress);
      this.readline.prependListener('close', () => {
        stdinStream.off('keypress', onKeypress);
      });
    } catch (error) {
      this.restoreWriteAndRaw(false);
      throw error;
    }

    let restored = false;
    return async () => {
      if (restored) return;
      restored = true;
      await this.transition;
      this.transition = this.doRestore(options).catch(() => undefined);
      await this.transition;
    };
  }

  private async doRestore(options: CookedInputOptions): Promise<void> {
    if (this.mode !== 'cooked') return;
    try {
      this.readline?.close();
    } finally {
      this.readline = null;
      this.restoreWriteAndRaw(true, options.useCursorHandoff ? options.cursorPosition : undefined);
    }
  }

  /** Kembalikan jalur tulis Ink, raw mode, dan (bila perlu) putar ulang frame Ink yang tertahan. */
  private restoreWriteAndRaw(replayFrame: boolean, anchor?: { row: number; col: number }): void {
    const out = stdoutStream as unknown as { write: WriteFn; setRawMode?: (b: boolean) => void };
    if (this.originalWrite) out.write = this.originalWrite;
    this.originalWrite = null;
    if (isMouseReporting()) out.write.call(stdoutStream, MOUSE_INTERACTIVE);
    try {
      if (this.stdinWasRaw) (stdinStream as unknown as { setRawMode: (b: boolean) => void }).setRawMode(true);
    } catch {
      // terminal mungkin sudah tidak valid; biarkan
    }
    this.mode = 'raw';
    if (replayFrame && this.heldFrame) {
      // kursor ada di baris input; pindahkan ke bawah dulu supaya frame Ink dimulai dari posisi yang benar
      const rows = stdoutStream.rows ?? 24;
      (out.write as WriteFn).call(stdoutStream, `\x1b[${rows};1H`);
      (out.write as WriteFn).call(stdoutStream, this.heldFrame);
    }
    this.heldFrame = null;
    void anchor;
  }

  /** Pemulihan darurat: tutup readline, pulihkan jalur tulis dan raw mode. */
  forceRestoreRawMode(): void {
    try {
      this.readline?.close();
    } catch {
      // ignore
    }
    this.readline = null;
    this.restoreWriteAndRaw(true);
  }
}

export const inputModeManager = new InputModeManager();
