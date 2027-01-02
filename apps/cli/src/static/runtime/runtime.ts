import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENV_HOME } from '@japanize/shared';
import { registry as commandRegistry } from '../../commands/registry';
import { resolveHome } from '../../shared/lib/db';
import { UsageError } from '../../shared/lib/quiz';
import { RuntimeClock } from '../clock.js';
import type { StepInput, StepResult } from '../types.js';
import { emptyCaptured } from './capture.js';
import { CtxFactory } from './context.js';
import { classifyError } from './errors.js';
import { LearnService } from './learn.js';
import { ScreenRenderer } from './render.js';
import { RuntimeSession } from './session.js';
import { RuntimeStore } from './store.js';

/** Folder data bawaan repo (fallback bila cwd bukan root repo dan tidak ada --data / env). */
const BUNDLED_DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../data');

export { classifyError } from './errors.js';

interface RuntimeInit {
  home?: string;
  data?: string;
  fresh?: boolean;
  seed?: number;
  now?: string;
}

/**
 * Fasad runtime statis. Hanya mengoordinasikan: menerima langkah, mencatat permintaan layar,
 * lalu mendelegasikan ke store (DB/deck), session (state), ctx (CLI context), learn, dan renderer.
 */
export class StaticRuntime {
  readonly clock: RuntimeClock;
  readonly home: string;
  readonly appRoot: string;
  private readonly session: RuntimeSession;
  private readonly store: RuntimeStore;
  private readonly learn: LearnService;
  private readonly ctx: CtxFactory;
  private readonly renderer: ScreenRenderer;
  private tmpHome: string | null = null;

  constructor(init: RuntimeInit = {}) {
    if (init.fresh) {
      this.tmpHome = mkdtempSync(resolve(tmpdir(), 'japanize-static-'));
      process.env[ENV_HOME] = this.tmpHome;
    } else if (init.home) {
      process.env[ENV_HOME] = resolve(init.home);
    }
    // Audio/efek suara tidak boleh berbunyi saat runner dipakai agent / CI.
    process.env.JAPANIZE_AUDIO ??= 'off';

    this.clock = new RuntimeClock(init.now);
    this.home = resolveHome();
    this.appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../');
    this.session = new RuntimeSession(this.clock, init.seed ?? Math.floor(Math.random() * 2 ** 32));
    // In fresh mode, default to bundled data if no data dir is explicitly provided
    const dataDir = init.data ?? (init.fresh ? BUNDLED_DATA : undefined);
    this.store = new RuntimeStore(dataDir, this.clock.now);
    this.learn = new LearnService(this.store, this.appRoot, this.clock);
    this.ctx = new CtxFactory(this.store, this.session, this.learn, this.appRoot);
    this.renderer = new ScreenRenderer(this.store, this.session, this.ctx, this.learn, this.appRoot);
  }

  get seed(): number {
    return this.session.seed;
  }
  get deck() {
    return this.store.deck;
  }
  get deckError() {
    return this.store.deckError;
  }
  get dataDir() {
    return this.store.dataDir;
  }
  get lastQuiz() {
    return this.session.lastQuiz;
  }

  /** Jalankan satu langkah. Tidak pernah melempar: galat dikembalikan di `error`. */
  async run(step: StepInput): Promise<StepResult> {
    const input = step.argv.join(' ');
    const result: StepResult = {
      ok: true,
      input,
      command: null,
      args: [],
      logs: [],
      screen: null,
      view: null,
      session: null,
      error: null,
      exit: false,
    };
    this.session.beginRun();
    const cap = emptyCaptured();

    try {
      if (step.seed !== undefined) this.session.setSeed(step.seed);
      if (step.now) this.clock.set(step.now);
      if (step.argv.length === 0) throw new UsageError('Perintah kosong.');

      const tokens = [step.argv[0].replace(/^\//, ''), ...step.argv.slice(1)];
      result.args = tokens.slice(1);

      if (['dashboard', 'status'].includes(tokens[0].toLowerCase())) {
        result.command = 'dashboard';
        cap.screen = 'dashboard';
      } else {
        // Resolusi pohon perintah yang sama dengan registry.dispatch: turun lewat sub-perintah
        // (mis. `set dataDir X`), sisa token = argumen handler.
        const { command, args } = commandRegistry.resolve(tokens);
        result.command = command.path.join(' ');
        result.args = args;
        if (command.path.length === 1 && command.name === 'restore' && args.length > 0) this.restore(args.join(' '));
        else await command.handler?.(this.ctx.build(cap), args);
      }
      await this.renderer.finish(cap, step, result);
    } catch (err) {
      result.ok = false;
      result.error = classifyError(err);
    }
    result.logs = [...this.session.logs, ...result.logs];
    result.exit = cap.exit;
    return result;
  }

  /** /restore butuh penanganan khusus karena harus menutup dan membuka ulang database. */
  private restore(path: string): void {
    const source = this.store.restore(path);
    this.session.lastQuiz = null;
    this.session.logs.push(`Database dipulihkan dari: ${source}`);
  }

  close(): void {
    this.store.close();
    if (this.tmpHome) rmSync(this.tmpHome, { recursive: true, force: true });
  }

  get envelopeInfo(): Record<string, unknown> {
    return { seed: this.session.seed, home: this.home, dataDir: this.store.dataDir };
  }
}
