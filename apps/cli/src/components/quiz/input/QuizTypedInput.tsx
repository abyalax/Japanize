import { useState } from 'react';
import { HINT_WORDS, QUIZ_HELP, SKIP_WORDS, STOP_WORDS } from '../../../lib/quiz';
import type { InputProps } from '.';
import { QuizPrompt } from '.';

export function QuizTypedInput({ question, quiz, notify, active }: InputProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const label = question.direction === 'id-ja' ? 'jawab (Jepang)' : 'jawab (Indonesia)';

  const submit = (raw: string) => {
    const text = raw.trim();
    setValue('');
    if (!text) return;
    const low = text.toLowerCase();
    if (HINT_WORDS.has(low)) {
      const hint = quiz.requestHint();
      notify(hint ? `Hint: ${hint}` : 'Hint dimatikan.');
    } else if (SKIP_WORDS.has(low)) quiz.skip();
    else if (STOP_WORDS.has(low)) quiz.stop();
    else if (low === '/help' || low === '/?') notify(QUIZ_HELP);
    else if (text.startsWith('/')) notify('Perintah quiz: /hint /skip /stop /help');
    else quiz.submit(text);
  };
  return <QuizPrompt label={label} value={value} onChange={setValue} onSubmit={submit} active={active} />;
}
