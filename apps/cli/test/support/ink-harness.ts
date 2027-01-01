/**
 * Shared harness for the Ink end-to-end tests: fake TTY streams, ANSI stripping, and a helper that mounts
 * <App> and exposes `press` / `command`. Keeping it here means each test file only describes its own setup.
 */

import { EventEmitter } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Tests must never play real audio: audio is switched off through the env (see lib/audio.ts).
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { getSettingValue, setSettingValue } from '@japanize/database';
import type { Instance } from 'ink';
import { render } from 'ink';
import React from 'react';
import type { AppProps } from '../../src/app/App';
import { App } from '../../src/app/App';
import { type AppContext, initContext } from '../../src/shared/lib/db';

export const SAMPLE = resolve(import.meta.dirname, '../../../../data/sample');

const ESCAPE_FLUSH_MS = 20;

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class FakeStdin extends EventEmitter {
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

export class FakeStdout extends EventEmitter {
  isTTY: boolean | undefined;
  frames: string[] = [];
  constructor(
    public columns = 100,
    public rows = 40,
    isTTY?: boolean,
  ) {
    super();
    this.isTTY = isTTY;
  }
  write(chunk: string, ...rest: unknown[]): boolean {
    // Ink writes '' to wait for its flush (waitUntilRenderFlush); that is not a frame.
    if (chunk !== '') this.frames.push(chunk);
    // Ink waits on the write callback to know the output is flushed (see waitUntilRenderFlush).
    const callback = rest.find((arg): arg is () => void => typeof arg === 'function');
    callback?.();
    return true;
  }
  get last(): string {
    return this.frames[this.frames.length - 1] ?? '';
  }
  /** last frame without ANSI escape sequences */
  get text(): string {
    return stripAnsi(this.last);
  }
}

export function stripAnsi(text: string): string {
  return text
    .replace(/(?:\u001B\][\s\S]*?(?:\u0007|\u001B\\)|\u009D[\s\S]*?(?:\u0007|\u009C))/g, '')
    .replace(/(?:\u001B\[|\u009B)[0-?]*[ -/]*[@-~]/g, '');
}

/** Copies the bundled sample data into a fresh temp dir so tests can mutate it freely. */
export function copySampleDataToTemp(prefix = 'japanize-sample-'): string {
  const dir = mkdtempSync(join(tmpdir(), `${prefix}${Date.now()}-`));
  mkdirSync(dir, { recursive: true });
  for (const file of readdirSync(SAMPLE)) copyFileSync(join(SAMPLE, file), join(dir, file));
  return dir;
}

export interface MountOptions {
  stdout?: FakeStdout;
  /** stream handed to Ink instead of `stdout` (e.g. a production frame wrapper around the fake) */
  inkStdout?: NodeJS.WriteStream;
  debug?: boolean;
  /** extra <App> props (route test seams) */
  props?: Partial<Omit<AppProps, 'app'>>;
}

/** Renders <App> against fake streams and returns helpers to drive it. */
export function mountApp(app: AppContext, options: MountOptions = {}) {
  const { stdout = new FakeStdout(), inkStdout, debug = true, props } = options;
  const stdin = new FakeStdin();
  const instance = render(React.createElement(App, { app, ...props }), {
    stdin: stdin as unknown as NodeJS.ReadStream,
    stdout: inkStdout ?? (stdout as unknown as NodeJS.WriteStream),
    debug,
    exitOnCtrlC: false,
    patchConsole: false,
  });
  const press = async (text: string) => {
    stdin.write(text);
    // Ink holds a lone Esc for `pendingInputFlushDelayMilliseconds` (20ms) to see whether an escape
    // sequence follows, so no render flush can observe it. This is the one timer the harness keeps.
    if (text === '\u001b') await sleep(ESCAPE_FLUSH_MS);
    await instance.waitUntilRenderFlush();
  };
  const command = async (line: string) => {
    await press('/');
    await press(line);
    await press('\r');
  };
  /** Esc twice (with a short pause) to leave whatever screen the app starts on. */
  const escapeTwice = async () => {
    await press('\u001b');
    await press('\u001b');
  };
  return { stdin, stdout, instance, press, command, escapeTwice };
}

/** Tes teks Indonesia: kunci locale=id bila home belum punya pilihan bahasa (default sekarang mengikuti sistem). */
function pinTestLocale(db: AppContext['db']): void {
  if (getSettingValue(db, 'locale') === undefined) setSettingValue(db, 'locale', 'id');
}

/** Boots <App> on the bundled sample data with a throwaway home dir; `cleanup` unmounts and deletes it. */
export async function bootSampleApp(homePrefix: string) {
  const home = mkdtempSync(join(tmpdir(), homePrefix));
  process.env.JAPANIZE_HOME = home;
  const app = initContext(SAMPLE);
  pinTestLocale(app.db);
  const mounted = mountApp(app);
  const cleanup = () => {
    mounted.instance.unmount();
    app.db.close();
    rmSync(home, { recursive: true, force: true });
  };
  await mounted.instance.waitUntilRenderFlush();
  return {
    app,
    instance: mounted.instance,
    stdout: mounted.stdout,
    press: mounted.press,
    command: mounted.command,
    escapeTwice: mounted.escapeTwice,
    cleanup,
  };
}

interface BootTestAppOptions {
  columns?: number;
  existingHome?: string;
  existingSampleDataDir?: string;
  homePrefix?: string;
  removeHomeOnCleanup?: boolean;
  removeSampleDataOnCleanup?: boolean;
}

export interface BootTestAppResult {
  app: AppContext;
  home?: string;
  stdout: FakeStdout;
  press: (text: string, delay?: number) => Promise<void>;
  pressEnter: () => Promise<void>;
  command: (line: string) => Promise<void>;
  cleanup: () => void;
  sampleDataDir: string;
  instance: Instance;
}

/**
 * Flexible boot helper for test apps with options for:
 * - Custom temp home or existing home
 * - Custom temp sample data or existing sample data
 * - Configurable cleanup behavior
 * - Color environment variable management
 */
export async function bootTestApp(options: BootTestAppOptions = {}): Promise<BootTestAppResult> {
  const {
    columns = 100,
    existingHome,
    existingSampleDataDir,
    homePrefix = 'japanize-test-',
    removeHomeOnCleanup = true,
    removeSampleDataOnCleanup = true,
  } = options;

  const home = existingHome ?? mkdtempSync(join(tmpdir(), `${homePrefix}${Date.now()}-${Math.random().toString(36).slice(2)}-`));
  const previousHome = process.env.JAPANIZE_HOME;
  process.env.JAPANIZE_HOME = home;

  const sampleDataDir = existingSampleDataDir ?? copySampleDataToTemp();
  const app = initContext(sampleDataDir);
  pinTestLocale(app.db);

  const previousForceColor = process.env.FORCE_COLOR;
  const previousNoColor = process.env.NO_COLOR;

  process.env.FORCE_COLOR = '0';
  delete process.env.NO_COLOR;

  try {
    const { stdout, press, command, instance } = mountApp(app, { stdout: new FakeStdout(columns) });
    const pressEnter = async () => {
      await press('\r');
    };
    const cleanup = () => {
      instance.unmount();
      app.db.close();
      if (removeHomeOnCleanup && !existingHome) rmSync(home, { recursive: true, force: true });
      if (removeSampleDataOnCleanup && !existingSampleDataDir) rmSync(sampleDataDir, { recursive: true, force: true });
      if (previousHome === undefined) delete process.env.JAPANIZE_HOME;
      else process.env.JAPANIZE_HOME = previousHome;
    };
    await instance.waitUntilRenderFlush();
    return { app, home, stdout, press, pressEnter, command, cleanup, sampleDataDir, instance };
  } finally {
    if (previousForceColor === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = previousForceColor;
    if (previousNoColor === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = previousNoColor;
  }
}
