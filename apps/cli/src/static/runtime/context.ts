import { INACTIVE_QUIZ } from '../../commands/inactiveControls.js';
import { registry as CommandRegistry } from '../../commands/registry';
import type { CliCtx, QuizControls, Screen } from '../../commands/types.js';
import type { StepError } from '../types.js';
import { type Captured, emptyCaptured } from './capture.js';
import { classifyError } from './errors.js';
import type { LearnService } from './learn.js';
import type { RuntimeSession } from './session.js';
import type { RuntimeStore } from './store.js';

interface CtxOptions {
  /** tujuan pesan log (default: log langkah berjalan) */
  sink?: string[];
  quiz?: QuizControls;
  screen?: Screen;
}

/** Membangun CliCtx headless: setiap "buka layar" hanya dicatat ke Captured. */
export class CtxFactory {
  constructor(
    private readonly store: RuntimeStore,
    private readonly session: RuntimeSession,
    private readonly learn: LearnService,
    private readonly appRoot: string,
  ) {}

  build(cap: Captured, opts: CtxOptions = {}): CliCtx {
    const sink = opts.sink;
    const { engine } = this.learn.get();
    return {
      learn: {
        engine,
        request: (intent) => {
          cap.learn = intent;
        },
      },
      app: { db: this.store.db, dataDir: this.store.dataDir, deck: this.store.deck, appRoot: this.appRoot },
      progress: this.store.progress,
      rng: this.session.rng,
      log: (message) => (sink ?? this.session.logs).push(message),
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
      lastQuiz: () => this.session.lastQuiz,
      showWords: (lesson) => {
        cap.words = { lesson };
      },
      showStats: (request = {}) => {
        this.store.progress.refresh();
        cap.stats = request;
      },
      cardsChanged: () => this.store.progress.refresh(),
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
      reloadDeck: (dir) => {
        const message = this.store.reload(dir);
        if (message) this.session.logs.push(message);
      },
      quiz: { current: opts.quiz ?? INACTIVE_QUIZ },
      currentScreen: opts.screen ?? 'dashboard',
      setTheme: (theme) => {
        // Theme switching is handled in the main App component
        // For static runtime, we just capture the theme change
        cap.theme = theme;
      },
    };
  }

  /**
   * Jalankan satu baris lewat registry seperti command palette di layar Quiz (tekan "/" atau ":"):
   * ctx.currentScreen = 'quiz' dan ctx.quiz menunjuk ke driver, sehingga /hint /skip /stop /pause /resume
   * memakai handler aslinya (termasuk pesan galat "hanya bisa saat quiz berjalan").
   */
  async dispatchInQuiz(controls: QuizControls, line: string): Promise<{ logs: string[]; error: StepError | null }> {
    const sink: string[] = [];
    const ctx = this.build(emptyCaptured(), { sink, quiz: controls, screen: 'quiz' });
    try {
      await CommandRegistry.dispatch(ctx, line);
      return { logs: sink, error: null };
    } catch (err) {
      return { logs: sink, error: classifyError(err) };
    }
  }
}
