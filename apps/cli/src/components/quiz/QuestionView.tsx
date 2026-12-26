import type { Question } from '@japanize/core';
import { DIRECTION_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import BigText from 'ink-big-text';
import type React from 'react';
import { PALETTE } from '../../lib/theme.js';
import { promptColor } from './colorUtils.js';

/** Largest ASCII prompt length that still fits an 80-column terminal in the "simple" big-text font. */
export const BIG_PROMPT_MAX_LENGTH = 8;

/** True when the prompt is short ASCII (romaji or a short Indonesian word) and can be drawn as big text. */
export function isBigPrompt(prompt: string): boolean {
  return /^[\x20-\x7e]+$/.test(prompt) && prompt.length > 0 && prompt.length <= BIG_PROMPT_MAX_LENGTH;
}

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
      <Box flexDirection="column" borderStyle="round" borderColor={PALETTE.accent} paddingX={4} paddingY={2}>
        <Box justifyContent="center">
          <Text dimColor>
            Soal {position}/{total}
          </Text>
        </Box>
        <Box justifyContent="center" marginTop={1}>
          {isBigPrompt(question.prompt) ? (
            <Box flexDirection="column" alignItems="center">
              <BigText text={question.prompt} font="simple" colors={[promptColor(question)]} />
              <Text dimColor>{question.prompt}</Text>
            </Box>
          ) : (
            <Box borderStyle="double" borderColor={promptColor(question)} paddingX={10} paddingY={2}>
              <Text bold color={promptColor(question)}>
                {question.prompt}
              </Text>
            </Box>
          )}
        </Box>
        <Box justifyContent="center" marginTop={1}>
          <Text dimColor>{DIRECTION_LABEL[question.direction]}</Text>
        </Box>
      </Box>
    </Box>
  );
}
