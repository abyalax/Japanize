import type { Question } from '@japanize/core';
import { useState } from 'react';
import { AnswerInput } from '@/components/AnswerInput';
import { Button } from '@/components/Button';
import { useWebUi } from '@/lib/i18n';

export interface TypedAnswerProps {
  question: Question;
  answered: boolean;
  onSubmit: (text: string) => void;
  onSkip: () => void;
}

export function TypedAnswer({ question, answered, onSubmit, onSkip }: TypedAnswerProps) {
  const ui = useWebUi();
  const [value, setValue] = useState('');
  const toJapanese = question.direction === 'id-ja';

  const submit = () => {
    if (!answered && value.trim()) onSubmit(value);
  };

  return (
    <div className="space-y-3">
      <AnswerInput
        aria-label={ui.yourAnswer}
        placeholder={toJapanese ? 'Type in kana or romaji' : 'Type the Indonesian meaning'}
        lang={toJapanese ? 'ja' : 'id'}
        readOnly={answered}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onEnter={submit}
      />
      {!answered && (
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onSkip}>
            Skip
          </Button>
          <Button onClick={submit} disabled={!value.trim()}>
            Check
          </Button>
        </div>
      )}
    </div>
  );
}
