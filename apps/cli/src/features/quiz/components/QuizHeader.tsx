// jscpd:ignore-start
import type { QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';
import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import { PALETTE } from '../../../shared/lib/theme';
import { useCliText } from '../../../shell/useCliText.js';
import { AnimatedBar, AnimatedScore } from '.';

// jscpd:ignore-end

interface QuizHeaderProps {
  quiz: QuizState;
  config: QuizConfig;
}

export function QuizHeader({ quiz, config }: QuizHeaderProps): React.JSX.Element {
  const ui = useCliText();
  return (
    <>
      <Text bold color={PALETTE.accent}>
        Quiz{' '}
        <Text dimColor>
          — {DIRECTION_LABEL[config.direction]} · {MODE_LABEL[config.mode]} · {quiz.total} soal
          {quiz.isPaused() && <Text color={PALETTE.warn}> ({ui.paused})</Text>}
        </Text>
      </Text>

      <Box>
        <Text>{'  '}</Text>
        <AnimatedBar ratio={quiz.total ? (quiz.finished ? quiz.total : quiz.position - 1) / quiz.total : 0} />
        <Text dimColor>{`  ${quiz.finished ? quiz.total : quiz.position - 1}/${quiz.total}   `}</Text>
        <AnimatedScore value={quiz.points} />
      </Box>
    </>
  );
}
