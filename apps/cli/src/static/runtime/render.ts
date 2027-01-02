import { registry as commandRegistry } from '../../commands/registry';
import type { LearnIntent } from '../../features/onboarding/host';
import { grammarUnitResult, quizUnitResult, sentencesUnitResult } from '../../features/onboarding/results';
import { learnView, resultJson } from '../../features/onboarding/views';
import { driveBuilder } from '../../features/quiz/engine/drive/driveBuilder';
import { drivePola } from '../../features/quiz/engine/drive/drivePola';
import { driveQuiz } from '../../features/quiz/engine/drive/driveQuiz';
import { driveTranslation } from '../../features/quiz/engine/drive/driveTranslation';
import type { DriveEnv, DriveUnit } from '../../features/quiz/engine/types';
import { loadGrammar } from '../../shared/lib/grammar';
import type { StepInput, StepResult } from '../types';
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
} from '../views.js';
import type { Captured } from './capture.js';
import { emptyCaptured } from './capture.js';
import type { CtxFactory } from './context.js';
import type { LearnService } from './learn.js';
import type { RuntimeSession } from './session.js';
import type { RuntimeStore } from './store.js';

/** Mengubah permintaan layar yang tercatat menjadi view atau session (quiz/grammar/learn). */
export class ScreenRenderer {
  constructor(
    private readonly store: RuntimeStore,
    private readonly session: RuntimeSession,
    private readonly ctx: CtxFactory,
    private readonly learn: LearnService,
    private readonly appRoot: string,
  ) {}

  private viewEnv(): ViewEnv {
    return {
      db: this.store.db,
      progress: this.store.progress,
      now: this.session.clock.now,
      deck: this.store.deck,
      deckError: this.store.deckError,
      dataDir: this.store.dataDir,
      appRoot: this.appRoot,
    };
  }

  private driveEnv(): DriveEnv {
    return {
      db: this.store.db,
      progress: this.store.progress,
      now: this.session.clock.now,
      rng: this.session.rng,
      dispatch: (controls, line) => this.ctx.dispatchInQuiz(controls, line),
    };
  }

  async finish(cap: Captured, step: StepInput, result: StepResult): Promise<void> {
    const env = this.viewEnv();
    const { store, session } = this;

    if (cap.quiz) {
      const out = await driveQuiz(this.driveEnv(), cap.quiz.config, cap.quiz.questions, step);
      result.screen = 'quiz';
      result.session = out.session;
      result.logs.push(...out.logs);
      if (out.lastQuiz) session.lastQuiz = out.lastQuiz;
      session.lastUnit = out.unit ?? null;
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
          const out = drivePola(store.dataDir, polaParams, step, session.rng);
          result.session = out.session;
          result.logs.push(...out.logs);
          session.lastUnit = out.unit ?? null;
        } else result.view = polaView(store.dataDir, polaParams, session.rng);
      } else {
        const patterns = loadGrammar(store.db, store.dataDir);
        const out =
          screen === 'build'
            ? driveBuilder(this.driveEnv(), patterns, params, step)
            : driveTranslation(this.driveEnv(), patterns, params, step);
        result.session = out.session;
        result.logs.push(...out.logs);
        session.lastUnit = out.unit ?? null;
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
   * `learn` / `learn <unit>`: tanpa jawaban hanya preview. Dengan `--auto` atau `--answer` runner
   * menjalankan perintah launch lewat driver yang sama, mencatat hasilnya ke engine onboarding.
   */
  private async finishLearn(intent: LearnIntent, step: StepInput, result: StepResult): Promise<void> {
    result.screen = 'learn';
    const hasInput = step.answers.length > 0 || Boolean(step.auto);
    if ((intent.type === 'next' || intent.type === 'open') && hasInput) {
      await this.runLearnSession(intent, step, result);
      return;
    }
    this.learn.respond(intent, result);
  }

  private async runLearnSession(intent: LearnIntent, step: StepInput, result: StepResult): Promise<void> {
    const { engine, host } = this.learn.get();
    const started = this.learn.startSession(intent, result.logs);
    if (!started) {
      result.view = learnView(engine);
      return;
    }
    try {
      const inner = emptyCaptured();
      const { command, args } = commandRegistry.resolve(started.line.replace(/^\//, '').split(/\s+/).filter(Boolean));
      this.session.lastUnit = null;
      await command.handler?.(this.ctx.build(inner), args);
      await this.finish(inner, step, result);

      const unit = this.session.lastUnit as DriveUnit | null;
      this.session.lastUnit = null;
      const at = this.session.clock.now().toISOString();
      if (unit?.kind === 'quiz' && unit.run.results.length > 0) host.report((ref) => quizUnitResult(ref, unit.run, at));
      else if (unit?.kind === 'grammar' && unit.attempts.length > 0)
        host.report((ref) => grammarUnitResult(ref, unit.attempts, at));
      else if (unit?.kind === 'sentences' && unit.grades.length > 0)
        host.report((ref) => sentencesUnitResult(ref, unit.exercises, unit.grades, at));

      const state = engine.state();
      const extra: Record<string, unknown> = { unit: started.unit, launch: started.line };
      extra.result = state.name === 'result' ? resultJson(state.view) : null;
      host.settle();
      result.screen = 'learn';
      result.view = learnView(engine, extra);
    } catch (err) {
      host.settle();
      throw err;
    }
  }
}
