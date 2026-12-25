import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { getCards } from '@japanize/database';
import type { QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { Box, Text } from 'ink';
import type { LimitState, QuizSession } from '../App';
import type { CliCtx, Screen } from '../command';
import { KanaChart } from '../components/kana/KanaChart.js';
import { KanaQuiz } from '../components/kana/KanaQuiz.js';
import { GlobalSearch } from '../components/search/GlobalSearch.js';
import { Words } from '../components/words/Words.js';
import type { AudioService } from '../lib/audio';
import type { AppContext } from '../lib/db';
import { type GrammarParams, loadGrammar } from '../lib/grammar';
import { retryQuestions } from '../lib/quiz';
import { PALETTE } from '../lib/theme.js';
import type { LearnHost } from '../onboarding/host';
import { reportGrammar, reportSentences } from '../onboarding/report';
import { Dashboard } from './Dashboard';
import { GrammarBuilder } from './GrammarBuilder';
import { GrammarStats } from './GrammarStats';
import { GrammarTranslate } from './GrammarTranslate';
import { Help } from './Help';
import { History } from './History';
import { Learn } from './Learn';
import { Patterns } from './Patterns';
import { Pola } from './Pola';
import { Quiz } from './Quiz';
import { SettingsScreen } from './Settings';
import { Stats } from './Stats';
import { Weak } from './Weak';

export interface RenderScreenProps {
  screen: Screen;
  hideRomaji: boolean;
  app: AppContext;
  vocab: ReturnType<typeof useVocabulary>;
  progress: ReturnType<typeof useProgress>;
  cards: ReturnType<typeof getCards>;
  wordsLesson: number | null;
  contentWidth: number;
  cardsVersion: number;
  session: QuizSession | null;
  grammarView: { params: GrammarParams; session: number };
  limit: LimitState;
  handleQuizFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  learnHost: LearnHost;
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  setScreen: (screen: Screen) => void;
  setCapturing: (capturing: boolean) => void;
  paletteOpen: boolean;
  log: string[];
  lessonCount: number;
  ctx: CliCtx;
  audio: AudioService;
  setInputFocused: (focused: boolean) => void;
}

export function RenderScreen({
  screen,
  hideRomaji,
  app,
  vocab,
  progress,
  cards,
  wordsLesson,
  contentWidth,
  cardsVersion,
  session,
  grammarView,
  limit,
  handleQuizFinish,
  learnHost,
  startQuiz,
  setScreen,
  setCapturing,
  paletteOpen,
  log,
  lessonCount,
  ctx,
  audio,
  setInputFocused,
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
          learn={learnHost.engine.dashboard()}
        />
      )}
      {screen === 'help' && <Help />}
      {screen === 'learn' && <Learn host={learnHost} active={!paletteOpen} onClose={() => setScreen('dashboard')} />}
      {screen === 'kana' && <KanaChart hideRomaji={hideRomaji} onClose={() => setScreen('dashboard')} />}
      {screen === 'kanaquiz' && (
        <KanaQuiz hideRomaji={hideRomaji} onClose={() => setScreen('dashboard')} setInputFocused={setInputFocused} />
      )}
      {['sentences', 'kanji', 'grammar', 'review'].includes(screen) && (
        <Box flexDirection="column" padding={2}>
          <Text color={PALETTE.accent} bold>
            {({ sentences: 'Sentences', kanji: 'Kanji', grammar: 'Grammar', review: 'Review' } as Record<string, string>)[screen]}
          </Text>
          <Text dimColor>Preview: fitur ini belum diimplementasi, segera hadir.</Text>
        </Box>
      )}
      {screen === 'words' && (
        <Words
          db={app.db}
          lesson={wordsLesson}
          version={cardsVersion}
          active={!paletteOpen}
          contentWidth={contentWidth}
          setInputFocused={setInputFocused}
        />
      )}
      {screen === 'search' && (
        <GlobalSearch
          db={app.db}
          version={cardsVersion}
          onClose={() => setScreen('dashboard')}
          setInputFocused={setInputFocused}
        />
      )}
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
          onComplete={(attempts) => reportGrammar(learnHost, attempts)}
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
          onComplete={(attempts) => reportGrammar(learnHost, attempts)}
        />
      )}
      {screen === 'pola' && (
        <Pola
          key={grammarView.session}
          dataDir={app.dataDir}
          params={grammarView.params}
          setCapture={setCapturing}
          onComplete={(exercises, grades) => reportSentences(learnHost, exercises, grades)}
        />
      )}
      {screen === 'gstats' && <GrammarStats key={grammarView.session} db={app.db} patterns={loadGrammar(app.db, app.dataDir)} />}
    </>
  );
}
