import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { getCards, loadSettings } from '@japanize/database';
import type { QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { Box, Text, type useStdout } from 'ink';
import type { LimitState, QuizSession } from '../App';
import type { CliCtx, Screen } from '../command';
import { CommandPalette } from '../components/command/CommandPalette';
import { Header } from '../components/Header';
import { RightSidebar } from '../components/RightSidebar';
import { StatusBar } from '../components/StatusBar';
import type { AudioService } from '../lib/audio';
import type { AppContext } from '../lib/db';
import type { GrammarParams } from '../lib/grammar';
import { LOG_SLOT_LINES, STATUS_BAR_LINES } from '../lib/layout';
import type { LearnHost } from '../onboarding/host';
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
  learnHost: LearnHost;
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  setScreen: (screen: Screen) => void;
  setCapturing: (capturing: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  log: string[];
  ctx: CliCtx;
  audio: AudioService;
  handleSubmit: (line: string) => void;
  sidebarVisible: boolean;
  sidebarFocused: boolean;
  blurSidebar: () => void;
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
  learnHost,
  startQuiz,
  setScreen,
  setCapturing,
  paletteOpen,
  setPaletteOpen,
  log,
  ctx,
  audio,
  handleSubmit,
  sidebarVisible,
  sidebarFocused,
  blurSidebar,
}: RenderAppLayoutProps) {
  const columns = stdout.columns ?? 80;
  const rows = stdout.rows ?? 24;
  const contentHeight = Math.max(1, rows - 7 - LOG_SLOT_LINES - STATUS_BAR_LINES);
  const sidebarWidth = columns >= 72 ? 25 : columns >= 50 ? 19 : 14;
  return (
    <Box flexDirection="column" height={stdout.rows}>
      <Header dataDir={settings.dataDir} cardCount={cards.length} lessonCount={lessonCount} settings={settings} />
      <Box flexDirection="row" height={contentHeight} flexShrink={1} overflow="hidden">
        <Box
          flexDirection="column"
          flexGrow={1}
          overflow="hidden"
          width={Math.max(1, columns - (sidebarVisible ? sidebarWidth : 0))}
        >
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
            learnHost={learnHost}
            startQuiz={startQuiz}
            setScreen={setScreen}
            setCapturing={setCapturing}
            paletteOpen={paletteOpen}
            log={log}
            lessonCount={lessonCount}
            ctx={ctx}
            audio={audio}
          />
          {(screen === 'dashboard' || paletteOpen) && screen !== 'quiz' && (
            <CommandPalette
              onSubmit={handleSubmit}
              onCancel={() => setPaletteOpen(false)}
              open={screen === 'dashboard' || paletteOpen}
              ctx={ctx}
              screen={screen}
            />
          )}
        </Box>
        {sidebarVisible && (
          <RightSidebar
            screen={screen}
            width={sidebarWidth}
            height={contentHeight}
            enabled={sidebarFocused && sidebarVisible && !paletteOpen && screen !== 'quiz'}
            onNavigate={(destination) => {
              setScreen(destination);
              blurSidebar();
            }}
            onBlur={blurSidebar}
            onOpenCommands={() => setPaletteOpen(true)}
          />
        )}
      </Box>
      {screen !== 'quiz' && (
        <Box paddingX={1} height={LOG_SLOT_LINES} flexShrink={0} overflow="hidden">
          {log.length > 0 && <Text dimColor>{`› ${log[log.length - 1]}`}</Text>}
        </Box>
      )}
      <StatusBar
        cardCount={cards.length}
        lessonCount={lessonCount}
        dataDir={app.dataDir}
        settings={settings}
        width={columns}
        sidebarVisible={sidebarVisible}
      />
    </Box>
  );
}
