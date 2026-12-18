import type { LastAnswer } from '@japanize/hooks';
import { Box, Text } from 'ink';
import type React from 'react';
import { describeFeedback, type Tone } from '../../lib/format.js';
import { inkColors } from '../../lib/theme.js';

const TONE_COLOR: Record<Tone, string> = { ok: inkColors.ok, warn: inkColors.warn, err: inkColors.err };

export function Feedback({ last }: { last: LastAnswer }): React.JSX.Element {
  const f = describeFeedback(last.result, last.streak);
  return (
    <Box marginTop={1}>
      <Text>
        {'  '}
        <Text bold color={TONE_COLOR[f.tone]}>
          {f.label}
        </Text>
        {f.detail}
      </Text>
    </Box>
  );
}
