/** Layar sambutan dan pilih level JLPT (welcome, startChoice). */
import { fill } from '@japanize/i18n';
import type { JlptLevel, WelcomeView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import type { MenuItem } from '../../controllers/menu.js';
import { Keys, Menu, Title } from './Shared.js';

export function Welcome({ view, cursor, items }: { view: WelcomeView; cursor: number; items: MenuItem[] }): React.JSX.Element {
  const text = useCliText();
  const { data } = view;
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right={text.welcomeTitle} />
      <Box marginTop={1} flexDirection="column">
        <Text>{text.welcomeIntro}</Text>
        <Box marginTop={1} flexDirection="column">
          <Text>{text.tracksIntro}</Text>
          <Text>
            {'  '}0 <Text bold>Kana</Text> <Text dimColor>{text.trackKana}</Text>
          </Text>
          <Text>
            {'  '}1 <Text bold>Lesson</Text> <Text dimColor>{text.trackLesson}</Text>
          </Text>
          <Text>
            {'  '}2 <Text bold>Grammar</Text> <Text dimColor>{text.trackGrammar}</Text>
          </Text>
          <Text>
            {'  '}3 <Text bold>Sentences</Text> <Text dimColor>{text.trackSentences}</Text>
          </Text>
        </Box>
        <Box marginTop={1} flexDirection="column">
          <Text>
            <Text dimColor>{text.dataFound} </Text>
            {data.tracks.map((t) => `${t.units} ${t.label.toLowerCase()}`).join(' · ')}
          </Text>
          <Text dimColor>
            {text.readyLevels}: {data.readyLevels.length > 0 ? data.readyLevels.join(', ') : '-'}
          </Text>
        </Box>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text>{text.pickLevel}</Text>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text={text.keysSkip} />
      </Box>
    </Box>
  );
}

export function StartChoice({
  fallback,
  readyLevels,
  cursor,
  items,
}: {
  fallback?: { requested: JlptLevel; offered: JlptLevel };
  readyLevels: readonly JlptLevel[];
  cursor: number;
  items: MenuItem[];
}): React.JSX.Element {
  const text = useCliText();
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right={text.chooseLevel} />
      <Box marginTop={1} flexDirection="column">
        {fallback ? (
          <>
            <Text color={PALETTE.warn}>{fill(text.levelMissing, { level: fallback.requested })}</Text>
            <Text dimColor>
              {text.readyNow}: {readyLevels.join(', ') || '-'}.
            </Text>
          </>
        ) : (
          <Text>{text.pickLevel}</Text>
        )}
      </Box>
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text={text.keysBack} />
      </Box>
    </Box>
  );
}
