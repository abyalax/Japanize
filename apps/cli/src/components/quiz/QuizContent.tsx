import type { QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';
import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import { PALETTE } from '../../lib/theme';
import { QuizAnswerInput } from './input/QuizAnswerInput';
import { QuestionView } from './QuestionView';

interface QuizContentProps {
  quiz: QuizState;
  config: QuizConfig;
  notice: { position: number; text: string } | null;

  /** false while the shell palette has the keys */
  active: boolean;

  setNotice: React.Dispatch<React.SetStateAction<{ position: number; text: string } | null>>;
}

export function QuizContent({ quiz, config, notice, active, setNotice }: QuizContentProps): React.JSX.Element | null {
  const current = quiz.current;

  if (!current) return null;

  const shownNotice = notice && notice.position === quiz.position ? notice.text : null;

  return (
    <Box flexDirection="column" marginTop={1} flexGrow={1}>
      <Text dimColor>
        {quiz.total} soal · {DIRECTION_LABEL[config.direction]} · pelajaran {config.lessons ? config.lessons.join(',') : 'semua'}{' '}
        · {MODE_LABEL[config.mode]}
      </Text>

      <Text dimColor>? /hint /skip /stop /pause (buka command pallete dengan /)</Text>

      {quiz.isPaused() && <Text color={PALETTE.warn}>Quiz di-pause. Gunakan /resume untuk melanjutkan.</Text>}

      <QuestionView question={current} position={quiz.position} total={quiz.total} />

      {shownNotice && <Text color={PALETTE.warn}>{`  ${shownNotice}`}</Text>}

      {/* Spacer: jawaban selalu di bagian bawah area layar. */}
      <Box flexGrow={1} />

      {!quiz.isPaused() && (
        <QuizAnswerInput
          key={quiz.position}
          question={current}
          mode={config.mode}
          quiz={quiz}
          active={active}
          notify={(text) =>
            setNotice({
              position: quiz.position,
              text,
            })
          }
        />
      )}
    </Box>
  );
}
