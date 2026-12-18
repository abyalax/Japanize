import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { getCards, loadSettings } from '@japanize/database';
import type { QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { Box, Text, type useStdout } from 'ink';
import type { LimitState, QuizSession } from '../App';
import { CommandPalette } from '../components/command/CommandPalette';
import { Header } from '../components/Header';
import { StatusBar } from '../components/StatusBar';
import type { AudioService } from '../lib/audio';
import type { CliCtx, Screen } from '../lib/commands';
import type { AppContext } from '../lib/db';
import type { GrammarParams } from '../lib/grammar';
import { LOG_SLOT_LINES } from '../lib/layout';
import { RenderScreen } from './RenderScreen';

interface RenderAppLayoutProps {
  stdout: ReturnType<typeof useStdout>['stdout'];
  settings: ReturnType<typeof loadSettings>;
  cards: ReturnType<typeof getCards>;
  lessonCount: number;
  screen: Screen;
  app: AppContext;
  vocab: ReturnType<typeof useVocabulary>;
  progress: ReturnType<typeof useProgress>;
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
  setPaletteOpen: (open: boolean) => void;
  log: string[];
  ctx: CliCtx;
  audio: AudioService;
  handleSubmit: (line: string) => void;
}

export function RenderAppLayout({
  stdout,
  settings,
  cards,
  lessonCount,
  screen,
  app,
  vocab,
  progress,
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
  setPaletteOpen,
  log,
  ctx,
  audio,
  handleSubmit,
}: RenderAppLayoutProps) {
  return (
    <Box flexDirection="column" height={stdout.rows}>
      <Header dataDir={settings.dataDir} cardCount={cards.length} lessonCount={lessonCount} settings={settings} />
      <Box flexDirection="column" flexGrow={1} overflow="hidden">
        {screen === 'dashboard' ? (
          <CommandPalette
            onSubmit={handleSubmit}
            onCancel={() => setPaletteOpen(false)}
            open={paletteOpen}
            ctx={ctx}
            screen={screen}
          />
        ) : (
          <RenderScreen
            screen={screen}
            app={app}
            vocab={vocab}
            progress={progress}
            cards={cards}
            wordsLesson={wordsLesson}
            cardsVersion={cardsVersion}
            session={session}
            grammarView={grammarView}
            limit={limit}
            handleQuizFinish={handleQuizFinish}
            startQuiz={startQuiz}
            setScreen={setScreen}
            setCapturing={setCapturing}
            paletteOpen={paletteOpen}
            log={log}
            lessonCount={lessonCount}
            ctx={ctx}
            audio={audio}
          />
        )}
        {paletteOpen && screen !== 'dashboard' && screen !== 'quiz' && (
          <CommandPalette
            onSubmit={handleSubmit}
            onCancel={() => setPaletteOpen(false)}
            open={paletteOpen}
            ctx={ctx}
            screen={screen}
          />
        )}
      </Box>
      {screen !== 'dashboard' && screen !== 'quiz' && (
        <Box paddingX={1} height={LOG_SLOT_LINES} flexShrink={0}>
          {log.length > 0 && <Text dimColor>{`› ${log[log.length - 1]}`}</Text>}
        </Box>
      )}
      <StatusBar cardCount={cards.length} lessonCount={lessonCount} dataDir={app.dataDir} settings={settings} />
    </Box>
  );
}
