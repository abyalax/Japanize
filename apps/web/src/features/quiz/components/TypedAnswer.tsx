import type { Question } from '@japanize/core';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { TextInput } from '@/components/TextInput';

export interface TypedAnswerProps {
  question: Question;
  answered: boolean;
  onSubmit: (text: string) => void;
  onSkip: () => void;
}

export function TypedAnswer({ question, answered, onSubmit, onSkip }: TypedAnswerProps) {
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const toJapanese = question.direction === 'id-ja';

  useEffect(() => {
    input.current?.focus();
  }, []);

  const submit = () => {
    if (!answered && value.trim()) onSubmit(value);
  };

  return (
    <div className="space-y-3">
      <TextInput
        ref={input}
        aria-label="Your answer"
        placeholder={toJapanese ? 'Type in kana or romaji' : 'Type the Indonesian meaning'}
        lang={toJapanese ? 'ja' : 'id'}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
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
