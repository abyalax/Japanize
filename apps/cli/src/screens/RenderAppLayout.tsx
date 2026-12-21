import type { loadSettings } from '@japanize/database';
import { Box, Text, type useStdout } from 'ink';
import { CommandPalette } from '../components/command/CommandPalette';
import { Header } from '../components/Header';
import { StatusBar } from '../components/StatusBar';
import { RightSidebar } from '../components/sidebar/RightSidebar.js';
import { LOG_SLOT_LINES, STATUS_BAR_LINES } from '../lib/layout';
import { RenderScreen, type RenderScreenProps } from './RenderScreen';

interface RenderAppLayoutProps extends RenderScreenProps {
  stdout: ReturnType<typeof useStdout>['stdout'];
  settings: ReturnType<typeof loadSettings>;
  setPaletteOpen: (open: boolean) => void;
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
            clickable={!paletteOpen && screen !== 'quiz'}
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
