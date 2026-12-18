/**
 * InputModeManager - Hybrid input architecture for Japanize
 *
 * Purpose: Solve Windows Japanese IME composition issues by temporarily switching
 * between Ink's raw mode (for TUI rendering) and native cooked mode (for IME text entry).
 *
 * Root Cause:
 * - Ink uses raw mode to capture individual keystrokes for TUI interactions
 * - Windows IME composition works in cooked mode where the terminal line-buffers input
 * - In raw mode, composition text is not displayed and candidate selection windows don't appear
 * - Only the final composed character is received after Enter
 *
 * Architecture:
 * - Keep Ink as the primary TUI renderer
 * - InputModeManager switches between Ink raw mode and native cooked-mode text input
 * - Use native terminal line input for Japanese text-entry fields
 * - Restore Ink input handling immediately after text is committed
 * - Ensure only one component owns stdin at any given time
 * - Prevent Ink from rendering while native input owns the terminal
 * - Restore terminal state in finally blocks
 *
 * Cursor Handoff:
 * - Before entering cooked mode, position cursor at the input field location
 * - Clear the input area to avoid visual artifacts
 * - Restore cursor position after input is complete
 */

import { createInterface, type Interface as ReadlineInterface } from 'node:readline';
import { stdin as stdinStream, stdout as stdoutStream } from 'node:process';

export type InputMode = 'raw' | 'cooked';

interface CookedInputOptions {
  prompt?: string;
  placeholder?: string;
  mask?: boolean;
  /** Input field position for cursor handoff (row, column from top-left) */
  cursorPosition?: { row: number; col: number };
  /** Whether to use cursor positioning to keep input visually integrated */
  useCursorHandoff?: boolean;
}

interface InputModeState {
  mode: InputMode;
  activeCookedSession: ReadlineInterface | null;
  stdinWasRaw: boolean;
  savedCursorPosition?: { row: number; col: number };
}

/**
 * Manages switching between Ink raw mode and native cooked mode for IME support.
 *
 * This is a singleton to ensure only one component owns stdin at any time.
 */
class InputModeManager {
  private state: InputModeState = {
    mode: 'raw',
    activeCookedSession: null,
    stdinWasRaw: false,
  };

  private isTransitioning = false;
  private transitionLock: Promise<void> | null = null;

  /**
   * Get the current input mode.
   */
  get currentMode(): InputMode {
    return this.state.mode;
  }

  /**
   * Check if cooked mode is currently active.
   */
  get isCookedMode(): boolean {
    return this.state.mode === 'cooked';
  }

  /**
   * Check if raw mode is currently active.
   */
  get isRawMode(): boolean {
    return this.state.mode === 'raw';
  }

  /**
   * Transition to cooked mode for native terminal line input.
   * This allows IME composition to work properly.
   *
   * @param options - Configuration for the cooked input session
   * @returns A function to restore raw mode
   */
  async enterCookedMode(options: CookedInputOptions = {}): Promise<() => Promise<void>> {
    // Wait for any existing transition to complete
    if (this.transitionLock) {
      await this.transitionLock;
    }

    // If already in cooked mode, return a no-op restore function
    if (this.state.mode === 'cooked') {
      return async () => {
        // No-op - let the original caller restore
      };
    }

    this.isTransitioning = true;

    try {
      // Save current state
      this.state.stdinWasRaw = (stdinStream as any).isRaw;

      // Cursor handoff: position cursor at input field location
      if (options.useCursorHandoff && options.cursorPosition) {
        this.state.savedCursorPosition = { ...options.cursorPosition };
        this.positionCursor(options.cursorPosition.row, options.cursorPosition.col);
        // Clear the line at cursor position to avoid visual artifacts
        this.clearLine();
      }

      // Disable Ink's raw mode
      if ((stdinStream as any).isRaw) {
        stdinStream.setRawMode(false);
      }

      // Update state
      this.state.mode = 'cooked';

      // Create readline interface for cooked input
      const rl = createInterface({
        input: stdinStream,
        output: stdoutStream,
        prompt: options.prompt || '',
        terminal: true,
      });

      this.state.activeCookedSession = rl;

      // Emit the prompt
      if (options.prompt) {
        rl.prompt();
      }

      // Return a function to restore raw mode
      const restoreRawMode = async () => {
        try {
          // Close the readline interface
          if (this.state.activeCookedSession) {
            this.state.activeCookedSession.close();
            this.state.activeCookedSession = null;
          }

          // Clear the input line if using cursor handoff
          if (options.useCursorHandoff && this.state.savedCursorPosition) {
            this.positionCursor(this.state.savedCursorPosition.row, this.state.savedCursorPosition.col);
            this.clearLine();
            this.state.savedCursorPosition = undefined;
          }

          // Restore Ink's raw mode if it was enabled before
          if (this.state.stdinWasRaw) {
            stdinStream.setRawMode(true);
          }

          // Update state
          this.state.mode = 'raw';
        } catch (error) {
          console.error('Error restoring raw mode:', error);
          // Attempt to restore to known good state
          try {
            stdinStream.setRawMode(false);
            this.state.mode = 'cooked';
          } catch {
            // Ignore - terminal may be in a bad state
          }
        }
      };

      return restoreRawMode;
    } catch (error) {
      console.error('Error entering cooked mode:', error);
      // Restore to raw mode on error
      try {
        if (this.state.stdinWasRaw) {
          stdinStream.setRawMode(true);
        }
        this.state.mode = 'raw';
      } catch {
        // Ignore
      }
      throw error;
    } finally {
      this.isTransitioning = false;
    }
  }

  /**
   * Force restore raw mode (emergency recovery).
   * Use this if the normal restore function fails or wasn't called.
   */
  forceRestoreRawMode(): void {
    try {
      // Close any active readline session
      if (this.state.activeCookedSession) {
        this.state.activeCookedSession.close();
        this.state.activeCookedSession = null;
      }

      // Force raw mode off first (to ensure clean state)
      stdinStream.setRawMode(false);

      // Then restore to raw mode if it was enabled before
      if (this.state.stdinWasRaw) {
        stdinStream.setRawMode(true);
      }

      this.state.mode = 'raw';
    } catch (error) {
      console.error('Error in force restore:', error);
    }
  }

  /**
   * Position the terminal cursor at a specific row and column.
   * Uses ANSI escape sequences for cursor positioning.
   *
   * @param row - Row number (1-based, from top)
   * @param col - Column number (1-based, from left)
   */
  private positionCursor(row: number, col: number): void {
    // ANSI escape sequence: ESC[row;colH
    stdoutStream.write(`\x1b[${row};${col}H`);
  }

  /**
   * Clear the current line from cursor position to end of line.
   * Uses ANSI escape sequence for line clearing.
   */
  private clearLine(): void {
    // ANSI escape sequence: ESC[K (clear from cursor to end of line)
    stdoutStream.write('\x1b[K');
  }

  /**
   * Read a line of input using cooked mode (IME-friendly).
   *
   * @param options - Configuration for the input
   * @returns The user's input line
   */
  async readLine(options: CookedInputOptions = {}): Promise<string> {
    const restoreRawMode = await this.enterCookedMode(options);

    try {
      return new Promise<string>((resolve, reject) => {
        const rl = this.state.activeCookedSession;
        if (!rl) {
          reject(new Error('No active readline session'));
          return;
        }

        rl.once('line', (line) => {
          resolve(line);
        });

        rl.once('SIGINT', () => {
          reject(new Error('SIGINT'));
        });

        rl.once('close', () => {
          // If line wasn't received, resolve with empty string
          resolve('');
        });
      });
    } finally {
      await restoreRawMode();
    }
  }

  /**
   * Get the active readline interface (if any).
   * This can be used to programmatically control the cooked input session.
   */
  getActiveReadline(): ReadlineInterface | null {
    return this.state.activeCookedSession;
  }
}

// Singleton instance
export const inputModeManager = new InputModeManager();

/**
 * Hook-like function for React components to use cooked mode input.
 * This is designed to be used in place of ink-text-input for Japanese text fields.
 *
 * @param options - Configuration for the input
 * @param onSubmit - Callback when user submits the input
 * @param onCancel - Callback when user cancels (Esc/SIGINT)
 */
export function useCookedInput(
  options: CookedInputOptions & {
    onSubmit: (value: string) => void;
    onCancel?: () => void;
  },
): {
  isActive: boolean;
  activate: () => Promise<void>;
  deactivate: () => Promise<void>;
} {
  let restoreFn: (() => Promise<void>) | null = null;

  const activate = async () => {
    restoreFn = await inputModeManager.enterCookedMode(options);

    const rl = inputModeManager.getActiveReadline();
    if (!rl) {
      throw new Error('Failed to create readline session');
    }

    rl.on('line', (line) => {
      options.onSubmit(line);
      deactivate();
    });

    rl.on('SIGINT', () => {
      if (options.onCancel) {
        options.onCancel();
      }
      deactivate();
    });
  };

  const deactivate = async () => {
    if (restoreFn) {
      await restoreFn();
      restoreFn = null;
    }
  };

  return {
    isActive: inputModeManager.isCookedMode,
    activate,
    deactivate,
  };
}
