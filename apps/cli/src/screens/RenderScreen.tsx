import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { getCards } from '@japanize/database';
import type { QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import type { LimitState, QuizSession } from '../App';
import type { CliCtx, Screen } from '../command';
import type { AudioService } from '../lib/audio';
import type { AppContext } from '../lib/db';
import { type GrammarParams, loadGrammar } from '../lib/grammar';
import { retryQuestions } from '../lib/quiz';
import { Dashboard } from './Dashboard';
import { GrammarBuilder } from './GrammarBuilder';
import { GrammarStats } from './GrammarStats';
import { GrammarTranslate } from './GrammarTranslate';
import { Help } from './Help';
import { History } from './History';
import { Patterns } from './Patterns';
import { Pola } from './Pola';
import { Quiz } from './Quiz';
import { SettingsScreen } from './Settings';
import { Stats } from './Stats';
import { Weak } from './Weak';
import { Words } from './Words';

interface RenderScreenProps {
  screen: Screen;
  app: AppContext;
  vocab: ReturnType<typeof useVocabulary>;
  progress: ReturnType<typeof useProgress>;
  cards: ReturnType<typeof getCards>;
  wordsLesson: number | null;
  cardsVersion: number;
  session: QuizSession | null;
  grammarView: { params: GrammarParams; session: number };
  limit: LimitState;
  handleQuizFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  setScreen: (screen: Screen) => void;
  setCapturing: (capturing: boolean) => void;
  paletteOpen: boolean;
  log: string[];
  lessonCount: number;
  ctx: CliCtx;
  audio: AudioService;
}

export function RenderScreen({
  screen,
  app,
  vocab,
  progress,
  cards,
  wordsLesson,
  cardsVersion,
  session,
  grammarView,
  limit,
  handleQuizFinish,
  startQuiz,
  setScreen,
  setCapturing,
  paletteOpen,
  log,
  lessonCount,
  ctx,
  audio,
}: RenderScreenProps) {
  return (
    <>
      {screen === 'dashboard' && (
        <Dashboard
          deck={vocab.deck}
          deckError={vocab.error}
          log={log}
          cardCount={cards.length}
          lessonCount={lessonCount}
          dueCount={progress.stats.dueCount(cards)}
        />
      )}
      {screen === 'help' && <Help />}
      {screen === 'words' && <Words db={app.db} lesson={wordsLesson} version={cardsVersion} active={!paletteOpen} />}
      {screen === 'stats' && <Stats progress={progress} cards={cards} />}
      {screen === 'settings' && <SettingsScreen db={app.db} />}
      {screen === 'weak' && <Weak progress={progress} cards={cards} limit={limit.weak} />}
      {screen === 'history' && <History db={app.db} limit={limit.history} />}
      {screen === 'quiz' && session && (
        <Quiz
          key={session.id}
          questions={session.questions}
          config={session.config}
          stats={progress.stats}
          onFinish={handleQuizFinish}
          onExit={() => setScreen('dashboard')}
          onRetry={(wrong) => startQuiz(session.config, retryQuestions(wrong, session.config))}
          ctx={ctx}
          audio={audio}
        />
      )}
      {screen === 'patterns' && <Patterns patterns={loadGrammar(app.db, app.dataDir)} patternId={grammarView.params.patternId} />}
      {screen === 'build' && (
        <GrammarBuilder
          key={grammarView.session}
          db={app.db}
          patterns={loadGrammar(app.db, app.dataDir)}
          params={grammarView.params}
          paletteOpen={paletteOpen}
          controls={ctx.grammar}
        />
      )}
      {screen === 'translate' && (
        <GrammarTranslate
          key={grammarView.session}
          db={app.db}
          patterns={loadGrammar(app.db, app.dataDir)}
          params={grammarView.params}
          setCapture={setCapturing}
          useCookedMode={grammarView.params.useCookedMode}
        />
      )}
      {screen === 'pola' && (
        <Pola key={grammarView.session} dataDir={app.dataDir} params={grammarView.params} setCapture={setCapturing} />
      )}
      {screen === 'gstats' && <GrammarStats key={grammarView.session} db={app.db} patterns={loadGrammar(app.db, app.dataDir)} />}
    </>
  );
}
