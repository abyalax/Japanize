import type { LastAnswer } from '@japanize/hooks';
import { Box, Text } from 'ink';
import type React from 'react';
import { describeFeedback, type Tone } from '../../../shared/lib/format';
import { PALETTE } from '../../../shared/lib/theme';

const TONE_COLOR: Record<Tone, string> = { ok: PALETTE.ok, warn: PALETTE.warn, err: PALETTE.err };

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
