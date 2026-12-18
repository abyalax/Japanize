import type { Question } from '@japanize/core';
import { DIRECTION_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../lib/theme.js';
import { promptColor } from './colorUtils.js';

export function QuestionView({
  question,
  position,
  total,
}: {
  question: Question;
  position: number;
  total: number;
}): React.JSX.Element {
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box flexDirection="column" borderStyle="round" borderColor={PALETTE.accent} paddingX={2} paddingY={1}>
        <Box justifyContent="center">
          <Text dimColor>
            Soal {position}/{total}
          </Text>
        </Box>
        <Box justifyContent="center" marginTop={1}>
          <Text bold color={promptColor(question)}>
            {question.prompt}
          </Text>
        </Box>
        <Box justifyContent="center" marginTop={1}>
          <Text dimColor>{DIRECTION_LABEL[question.direction]}</Text>
        </Box>
      </Box>
    </Box>
  );
}
