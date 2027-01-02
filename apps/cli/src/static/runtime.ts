/**
 * Runtime statis: membuka database + deck seperti mode interaktif, lalu menjalankan perintah lewat
 * CommandRegistry yang SAMA (jalur argumen identik dengan command palette) dengan CliCtx headless.
 *
 * CliCtx interaktif membuka layar Ink; di sini setiap "buka layar" hanya dicatat, lalu hasilnya
 * dikeluarkan sebagai data (view) atau dijalankan sebagai sesi (quiz/build/translate) oleh driver.
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Rng, seededRng } from '@japanize/core';
import { loadDeck } from '@japanize/core/node';
import { type DB, importDeck, openDatabase, restoreDatabaseFile } from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import { CommandUsageError, type Deck, ENV_HOME, UnknownCommandError } from '@japanize/shared';
import { INACTIVE_QUIZ } from '../commands/inactiveControls';
import { registry as commandRegistry } from '../commands/registry';
import type { CliCtx, GrammarScreen, LastQuiz, QuizControls, Screen, StatsRequest } from '../commands/types';
import { createLearn } from '../features/onboarding/engine';
import { LearnHost as Host, type LearnHost, type LearnIntent } from '../features/onboarding/host';
import { grammarUnitResult, quizUnitResult, sentencesUnitResult } from '../features/onboarding/results';
import {
  briefingJson as briefingOf,
  learnView,
  levelView,
  pathView,
  resultJson,
  welcomeJson,
} from '../features/onboarding/views';
import { driveBuilder } from '../features/quiz/engine/drive/driveBuilder';
import { drivePola } from '../features/quiz/engine/drive/drivePola';
import { driveQuiz } from '../features/quiz/engine/drive/driveQuiz';
import { driveTranslation } from '../features/quiz/engine/drive/driveTranslation';
import type { DriveEnv, DriveUnit } from '../features/quiz/engine/types';
import { initContext, resolveDbPath, resolveHome } from '../shared/lib/db';
import { type GrammarParams, loadGrammar } from '../shared/lib/grammar';
import { UsageError } from '../shared/lib/quiz';
import { RuntimeClock } from './clock.js';
import { createHeadlessProgress } from './progress.js';
import type { StepError, StepInput, StepResult } from './types.js';
import {
  dashboardView,
  gstatsView,
  helpView,
  historyView,
  listeningView,
  patternsView,
  polaView,
  settingsView,
  statsView,
  type ViewEnv,
  weakView,
  wordsView,
} from './views.js';

export interface RuntimeInit {
  home?: string;
  data?: string;
  fresh?: boolean;
  seed?: number;
  now?: string;
}

/** Folder data bawaan repo (fallback bila cwd bukan root repo dan tidak ada --data / env). */
const BUNDLED_DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../data');

/** Apa yang diminta handler selama satu perintah (layar yang akan dibuka di mode interaktif). */
interface Captured {
  screen: 'help' | 'dashboard' | null;
  grammar: { screen: GrammarScreen; params: GrammarParams } | null;
  quiz: { config: Parameters<CliCtx['startQuiz']>[0]; questions: Parameters<CliCtx['startQuiz']>[1] } | null;
  words: { lesson: number | null } | null;
  stats: StatsRequest | null;
  settings: boolean;
  weak: { limit: number } | null;
  listening: { lesson?: number } | null;
  history: { limit: number } | null;
  learn: LearnIntent | null;
  exit: boolean;
  theme?: import('@japanize/shared').Theme;
}

const emptyCaptured = (): Captured => ({
  screen: null,
  grammar: null,
  quiz: null,
  words: null,
  stats: null,
  settings: false,
  weak: null,
  listening: null,
  history: null,
  learn: null,
  exit: false,
});

interface CtxOptions {
  /** tujuan pesan log (default: log langkah berjalan) */
  sink?: string[];
  quiz?: QuizControls;
  screen?: Screen;
}

const BUG_ERRORS = [TypeError, ReferenceError, RangeError, SyntaxError];

export function classifyError(err: unknown): StepError {
  if (err instanceof UnknownCommandError) return { kind: 'unknown-command', message: err.message, hint: err.hint };
  if (err instanceof CommandUsageError) {
    const hint = err.subcommands.length > 0 ? `Subperintah: ${err.subcommands.join(', ')}` : undefined;
    return { kind: 'usage', message: err.message, ...(hint ? { hint } : {}) };
  }
  const error = err instanceof Error ? err : new Error(String(err));
  if (BUG_ERRORS.some((c) => error instanceof c)) return { kind: 'internal', message: error.message, stack: error.stack };
  // UsageError, QuizError, DataError, CardError, ImportError, dan Error biasa dari parser argumen
  // (mis. pola tidak ditemukan) semuanya pesan berbahasa Indonesia yang ditujukan ke pengguna.
  return { kind: 'usage', message: error.message };
}

export class StaticRuntime {
  seed: number;
  home: string;
  dataDir: string | null;
  appRoot: string;
  deck: Deck | null = null;
  deckError: string | null = null;
  lastQuiz: LastQuiz | null = null;
  readonly clock: RuntimeClock;
  private db!: DB;
  private progress!: ProgressState;
  private rng: Rng;
  private tmpHome: string | null = null;
  private logs: string[] = [];
  private learnCache: LearnHost | null = null;
  /** data mentah sesi terakhir yang dijalankan driver (untuk memetakan hasil ke unit belajar) */
  private lastUnit: DriveUnit | null = null;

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
    this.seed = init.seed ?? Math.floor(Math.random() * 2 ** 32);
    this.rng = seededRng(this.seed);
    this.home = resolveHome();
    this.appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../');

    const app = initContext(init.data);
    this.db = app.db;
    this.dataDir = app.dataDir ?? (existsSync(BUNDLED_DATA) ? BUNDLED_DATA : null);
    this.importDeckFrom(this.dataDir);
    this.progress = createHeadlessProgress(this.db, this.clock.now);
  }

  /** Muat folder data lalu gabungkan ke database (sama dengan yang dilakukan App.tsx saat start). */
  private importDeckFrom(dir: string | null): void {
    if (!dir) return;
    try {
      const deck = loadDeck(dir);
      importDeck(this.db, deck);
      this.deck = deck;
      this.deckError = null;
    } catch (err) {
      this.deck = null;
      this.deckError = (err as Error).message;
    }
  }

  private reloadDeck(dir?: string): void {
    if (dir) this.dataDir = resolve(dir);
    this.importDeckFrom(this.dataDir);
    if (this.deckError) this.logs.push(`Gagal memuat deck: ${this.deckError}`);
    this.progress.refresh();
  }

  /**
   * /restore di mode interaktif hanya menampilkan petunjuk (DB sedang terbuka). Runner statis
   * benar-benar memulihkan: tutup koneksi, salin backup, buka lagi, lalu muat ulang deck.
   */
  private restore(path: string): void {
    const dbPath = resolveDbPath();
    const source = resolve(path);
    if (!existsSync(source)) throw new UsageError(`Backup tidak ditemukan: ${source}`);
    this.db.close();
    try {
      restoreDatabaseFile(source, dbPath);
    } finally {
      this.db = openDatabase(dbPath);
    }
    this.progress = createHeadlessProgress(this.db, this.clock.now);
    this.importDeckFrom(this.dataDir);
    this.progress.refresh();
    this.lastQuiz = null;
    this.logs.push(`Database dipulihkan dari: ${source}`);
  }

  /**
   * Jalankan satu baris lewat registry seperti command palette di layar Quiz (tekan "/" atau ":"):
   * ctx.currentScreen = 'quiz' dan ctx.quiz menunjuk ke driver, sehingga /hint /skip /stop /pause /resume
   * memakai handler aslinya (termasuk pesan galat "hanya bisa saat quiz berjalan").
   */
  private async dispatchInQuiz(controls: QuizControls, line: string): Promise<{ logs: string[]; error: StepError | null }> {
    const sink: string[] = [];
    const ctx = this.buildCtx(emptyCaptured(), { sink, quiz: controls, screen: 'quiz' });
    try {
      await commandRegistry.dispatch(ctx, line);
      return { logs: sink, error: null };
    } catch (err) {
      return { logs: sink, error: classifyError(err) };
    }
  }

  private viewEnv(): ViewEnv {
    return {
      db: this.db,
      progress: this.progress,
      now: this.clock.now,
      deck: this.deck,
      deckError: this.deckError,
      dataDir: this.dataDir,
      appRoot: this.appRoot,
    };
  }

  private driveEnv(): DriveEnv {
    return {
      db: this.db,
      progress: this.progress,
      now: this.clock.now,
      rng: this.rng,
      dispatch: (controls, line) => this.dispatchInQuiz(controls, line),
    };
  }

  /** Engine onboarding runner statis: satu per runtime, memakai database dan jam yang sama. */
  private getLearn(): { engine: LearnHost['engine']; host: LearnHost } {
    if (!this.learnCache) {
      const { engine, source } = createLearn({
        db: this.db,
        dataDir: () => this.dataDir,
        appRoot: this.appRoot,
        now: () => this.clock.now(),
      });
      this.learnCache = new Host(engine, source);
    }
    // Deck/folder data bisa berubah antar langkah (/data, /import): hitung ulang daftar unit.
    this.learnCache.invalidate();
    return { engine: this.learnCache.engine, host: this.learnCache };
  }

  private buildCtx(cap: Captured, opts: CtxOptions = {}): CliCtx {
    const sink = opts.sink;
    const learn = this.getLearn();
    return {
      learn: {
        engine: learn.engine,
        request: (intent) => {
          cap.learn = intent;
        },
      },
      app: { db: this.db, dataDir: this.dataDir, deck: this.deck, appRoot: this.appRoot },
      progress: this.progress,
      rng: this.rng,
      log: (message) => (sink ?? this.logs).push(message),
      setScreen: (screen) => {
        if (screen === 'help' || screen === 'dashboard') cap.screen = screen;
      },
      openGrammar: (screen, params = {}) => {
        cap.grammar = { screen, params };
      },
      exit: () => {
        cap.exit = true;
      },
      startQuiz: (config, questions) => {
        cap.quiz = { config, questions };
      },
      lastQuiz: () => this.lastQuiz,
      showWords: (lesson) => {
        cap.words = { lesson };
      },
      showStats: (request = {}) => {
        this.progress.refresh();
        cap.stats = request;
      },
      cardsChanged: () => this.progress.refresh(),
      showSettings: () => {
        cap.settings = true;
      },
      showListening: (lesson) => {
        cap.listening = { lesson };
      },
      showWeak: (limit = 10) => {
        cap.weak = { limit };
      },
      showHistory: (limit = 10) => {
        cap.history = { limit };
      },
      reloadDeck: (dir) => this.reloadDeck(dir),
      quiz: { current: opts.quiz ?? INACTIVE_QUIZ },
      currentScreen: opts.screen ?? 'dashboard',
      setTheme: (theme) => {
        // Theme switching is handled in the main App component
        // For static runtime, we just capture the theme change
        cap.theme = theme;
      },
    };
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
    this.logs = [];
    const cap = emptyCaptured();

    try {
      if (step.seed !== undefined) {
        this.seed = step.seed;
        this.rng = seededRng(step.seed);
      }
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
        else await command.handler?.(this.buildCtx(cap), args);
      }

      await this.finish(cap, step, result);
    } catch (err) {
      result.ok = false;
      result.error = classifyError(err);
    }
    result.logs = [...this.logs, ...result.logs];
    result.exit = cap.exit;
    return result;
  }

  /** Ubah permintaan layar yang tercatat menjadi view/session. */
  private async finish(cap: Captured, step: StepInput, result: StepResult): Promise<void> {
    const env = this.viewEnv();
    if (cap.quiz) {
      const out = await driveQuiz(this.driveEnv(), cap.quiz.config, cap.quiz.questions, step);
      result.screen = 'quiz';
      result.session = out.session;
      result.logs.push(...out.logs);
      if (out.lastQuiz) this.lastQuiz = out.lastQuiz;
      this.lastUnit = out.unit ?? null;
      return;
    }
    if (cap.grammar) {
      const { screen, params } = cap.grammar;
      result.screen = screen;
      if (screen === 'patterns') result.view = patternsView(env, params.patternId);
      else if (screen === 'gstats') result.view = gstatsView(env);
      else if (screen === 'pola') {
        const polaId = params.patternId === undefined ? undefined : Number(params.patternId);
        const polaParams = { polaId, count: params.count, lesson: params.lesson };
        if (step.answers.length > 0 || step.auto) {
          const out = drivePola(this.dataDir, polaParams, step, this.rng);
          result.session = out.session;
          result.logs.push(...out.logs);
          this.lastUnit = out.unit ?? null;
        } else result.view = polaView(this.dataDir, polaParams, this.rng);
      } else {
        const patterns = loadGrammar(this.db, this.dataDir);
        const out =
          screen === 'build'
            ? driveBuilder(this.driveEnv(), patterns, params, step)
            : driveTranslation(this.driveEnv(), patterns, params, step);
        result.session = out.session;
        result.logs.push(...out.logs);
        this.lastUnit = out.unit ?? null;
      }
      return;
    }
    if (cap.learn) {
      await this.finishLearn(cap.learn, step, result);
      return;
    }
    if (cap.words) [result.screen, result.view] = ['words', wordsView(env, cap.words.lesson)];
    else if (cap.stats) [result.screen, result.view] = ['stats', statsView(env, cap.stats)];
    else if (cap.settings) [result.screen, result.view] = ['settings', settingsView(env)];
    else if (cap.listening) [result.screen, result.view] = ['listening', listeningView(env, cap.listening.lesson)];
    else if (cap.weak) [result.screen, result.view] = ['weak', weakView(env, cap.weak.limit)];
    else if (cap.history) [result.screen, result.view] = ['history', historyView(env, cap.history.limit)];
    else if (cap.screen === 'help') [result.screen, result.view] = ['help', helpView()];
    else if (cap.screen === 'dashboard') [result.screen, result.view] = ['dashboard', dashboardView(env)];
  }

  /**
   * `learn` / `learn <unit>`: tanpa jawaban hanya preview (langkah berikutnya + perintah launch). Dengan
   * `--auto` atau `--answer` runner menjalankan perintah launch lewat driver yang sama, mencatat hasilnya
   * ke engine onboarding (progres tersimpan di database), lalu menampilkan hasil + opsi berikutnya.
   */
  private async finishLearn(intent: LearnIntent, step: StepInput, result: StepResult): Promise<void> {
    const { engine, host } = this.getLearn();
    result.screen = 'learn';
    const hasInput = step.answers.length > 0 || Boolean(step.auto);
    if ((intent.type === 'next' || intent.type === 'open') && hasInput) {
      await this.runLearnSession(intent, step, result);
      return;
    }
    if (intent.type === 'reset') {
      if (!intent.confirmed) throw new UsageError('Reset progres belajar butuh konfirmasi: tambahkan --yes.');
      engine.resetProgress();
      host.settle();
      result.logs.push('Progres belajar direset.');
      result.view = learnView(engine, { reset: true });
    } else if (intent.type === 'path') result.view = pathView(engine);
    else if (intent.type === 'welcome') result.view = welcomeJson(engine.welcome());
    else if (intent.type === 'level') result.view = levelView(engine);
    else if (intent.type === 'open') result.view = learnView(engine, { briefing: briefingOf(engine.briefing(intent.ref)) });
    else result.view = learnView(engine);
  }

  private async runLearnSession(intent: LearnIntent, step: StepInput, result: StepResult): Promise<void> {
    const { engine, host } = this.getLearn();
    const launched: string[] = [];
    host.attach({
      run: async (line) => {
        launched.push(line);
      },
      navigate: () => {},
      log: (message) => result.logs.push(message),
    });
    // Runner tidak punya layar pengantar: bila belum selesai, pakai level bawaan lalu langsung mulai.
    const before = engine.state().name;
    if (before === 'welcome' || before === 'startChoice') engine.dispatch({ type: 'skip' });
    host.request(intent);
    // `open` berhenti di briefing (layar interaktif menunggu Enter); runner langsung menekan Mulai.
    if (engine.state().name === 'briefing') host.dispatch({ type: 'enter' });
    const link = host.link;
    const line = launched[0];
    if (!link || !line) {
      // Tidak ada langkah yang bisa dijalankan (semua lulus / belum ada konten).
      host.settle();
      result.view = learnView(engine);
      return;
    }
    try {
      const inner = emptyCaptured();
      const { command, args } = commandRegistry.resolve(line.replace(/^\//, '').split(/\s+/).filter(Boolean));
      this.lastUnit = null;
      await command.handler?.(this.buildCtx(inner), args);
      await this.finish(inner, step, result);
      const unit = this.lastUnit as DriveUnit | null;
      this.lastUnit = null;
      const at = this.clock.now().toISOString();
      if (unit?.kind === 'quiz' && unit.run.results.length > 0) host.report((ref) => quizUnitResult(ref, unit.run, at));
      else if (unit?.kind === 'grammar' && unit.attempts.length > 0)
        host.report((ref) => grammarUnitResult(ref, unit.attempts, at));
      else if (unit?.kind === 'sentences' && unit.grades.length > 0)
        host.report((ref) => sentencesUnitResult(ref, unit.exercises, unit.grades, at));
      const state = engine.state();
      const extra: Record<string, unknown> = { unit: `${link.ref.track}:${link.ref.number}`, launch: line };
      extra.result = state.name === 'result' ? resultJson(state.view) : null;
      host.settle();
      result.screen = 'learn';
      result.view = learnView(engine, extra);
    } catch (err) {
      host.settle();
      throw err;
    }
  }

  close(): void {
    try {
      this.db.close();
    } catch {
      // sudah tertutup
    }
    if (this.tmpHome) rmSync(this.tmpHome, { recursive: true, force: true });
  }

  get envelopeInfo(): Record<string, unknown> {
    return { seed: this.seed, home: this.home, dataDir: this.dataDir };
  }
}
