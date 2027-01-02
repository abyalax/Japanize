import { Box, Text, useInput } from 'ink';
import { useState } from 'react';
import { Confirmation } from '../../../../components/ui/input/Confirmation';
import { NO_WORDS, SKIP_WORDS, STOP_WORDS, YES_WORDS } from '../../../../shared/lib/quiz';
import { useCliText } from '../../../../shell/useCliText';
import { type InputProps, QuizPrompt } from '..';
import { answerColor, shownAnswer } from '../colorUtils';

export function QuizFlashInput({ question, quiz, notify, active }: InputProps): React.JSX.Element {
  const [revealed, setRevealed] = useState(false);
  const [value, setValue] = useState('');
  const [flashChoice, setFlashChoice] = useState<'yes' | 'no' | null>(null);
  const text = useCliText();

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (STOP_WORDS.has(low)) return quiz.stop();
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (!revealed) return setRevealed(true);
    if (YES_WORDS.has(low)) return quiz.grade(true);
    if (NO_WORDS.has(low)) return quiz.grade(false);
    notify(text.flashInvalid);
  };

  // Handle keyboard input for flashcard confirmation
  useInput(
    (input, key) => {
      if (!revealed) return;
      const low = input.toLowerCase();

      // Arrow keys hanya untuk navigasi (highlight), tidak langsung submit
      // ArrowLeft → Yes, ArrowRight → No (reversed)
      if (key.leftArrow) setFlashChoice('yes');
      else if (key.rightArrow) setFlashChoice('no');
      // Y/N juga hanya untuk navigasi (highlight), tidak langsung submit
      else if (low === 'y' || low === 'yes') setFlashChoice('yes');
      else if (low === 'n' || low === 'no') setFlashChoice('no');
      // Enter untuk submit action berdasarkan pilihan yang disorot
      else if (key.return) {
        if (flashChoice === 'yes') quiz.grade(true);
        else if (flashChoice === 'no') quiz.grade(false);
        else quiz.grade(false); // Default to no
      }
    },
    { isActive: revealed && active },
  );

  return (
    <Box flexDirection="column" marginTop={1}>
      {revealed ? (
        <>
          <Text>
            <Text dimColor>{`  ${text.flashAnswerLabel}`}</Text>
            <Text color={answerColor(question)}>{shownAnswer(question)}</Text>
          </Text>
          <Confirmation
            message={text.flashRecall}
            yesLabel={text.flashYes}
            noLabel={text.flashNo}
            onYes={() => quiz.grade(true)}
            onNo={() => quiz.grade(false)}
            choice={flashChoice}
            isActive={false}
          />
        </>
      ) : (
        <QuizPrompt active={active} label={text.flashReveal} value={value} onChange={setValue} onSubmit={submit} />
      )}
    </Box>
  );
}
