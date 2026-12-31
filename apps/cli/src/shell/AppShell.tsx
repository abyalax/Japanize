import { Box, Text, useWindowSize } from 'ink';
import { Outlet } from 'react-router';
import { CommandPalette } from '../components/command/CommandPallete.js';
import { Header } from '../components/layout/Header.js';
import { RightSidebar } from '../components/layout/sidebar/RightSidebar.js';
import { StatusBar } from '../components/ui/StatusBar.js';
import { LOG_SLOT_LINES } from '../shared/lib/layout.js';
import { ScrollViewport } from './ScrollViewport.js';
import { useServices } from './services.js';
import { TranscriptList } from './TranscriptList.js';

/** The single command palette, at the top of the scrollable area. */
function ShellPalette() {
  const { ctx, screen, meta, paletteOpen, setPaletteOpen, sidebarActive, handleSubmit, viewport, setSuggesting } = useServices();
  const open = paletteOpen || meta.keys === 'palette';
  return (
    <Box flexDirection="column" paddingX={1} flexShrink={0}>
      <CommandPalette
        onSubmit={handleSubmit}
        onCancel={() => setPaletteOpen(false)}
        ctx={ctx}
        open={open}
        focused={open && !sidebarActive}
        screen={screen}
        onType={viewport.toTop}
        onSuggesting={setSuggesting}
      />
    </Box>
  );
}

/** The active screen. Short screens stretch to the bottom; a self-paged one is exactly one viewport tall. */
function ScreenSlot() {
  const { meta, viewport } = useServices();
  if (!meta.selfPaged) return <Outlet />;
  return (
    <Box flexDirection="column" height={viewport.height} flexShrink={0} overflow="hidden">
      {/* flexShrink 0: Ink would otherwise squash rows on top of each other instead of clipping */}
      <Box flexDirection="column" flexShrink={0} minHeight={viewport.height}>
        <Outlet />
      </Box>
    </Box>
  );
}

/** Root route component: header, scrollable palette + active screen (<Outlet />), sidebar and footer. */
export function AppShell() {
  const s = useServices();
  const { columns, rows } = useWindowSize();
  const paletteOpen = s.paletteOpen || s.meta.keys === 'palette';
  return (
    <Box flexDirection="column" height={rows}>
      <Box flexShrink={0} flexDirection="column">
        <Header
          dataDir={s.app.dataDir}
          cardCount={s.cards.length}
          lessonCount={s.lessonCount}
          settings={s.settings}
          compact={s.meta.header === 'compact'}
        />
      </Box>

      <Box flexDirection="row" flexGrow={1} flexShrink={1} flexBasis={0} overflow="hidden">
        <ScrollViewport width={s.contentWidth}>
          <ShellPalette />
          {!s.paletteOpen && !s.quizActive && <TranscriptList />}
          <ScreenSlot />
        </ScrollViewport>
        {s.sidebarVisible && (
          <RightSidebar
            screen={s.screen}
            width={s.sidebarWidth}
            height={s.viewport.height}
            enabled={s.sidebarActive}
            clickable={s.meta.keys !== 'screen'}
            onNavigate={(destination) => {
              s.setScreen(destination);
              s.blurSidebar();
            }}
            onBlur={s.blurSidebar}
            onOpenCommands={() => {
              s.blurSidebar();
              s.viewport.toTop();
              s.setPaletteOpen(true);
            }}
          />
        )}
      </Box>

      <Box paddingX={1} height={LOG_SLOT_LINES} flexShrink={0} overflow="hidden">
        <Text dimColor wrap="truncate-end">
          {s.log[s.log.length - 1] || ' '}
        </Text>
      </Box>
      <Box flexShrink={0}>
        <StatusBar
          cardCount={s.cards.length}
          lessonCount={s.lessonCount}
          dataDir={s.app.dataDir}
          settings={s.settings}
          width={columns ?? 80}
          sidebarVisible={s.sidebarVisible}
          status={s.quizActive ? 'quiz active' : 'ready'}
        />
      </Box>
    </Box>
  );
}
