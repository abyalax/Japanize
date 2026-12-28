import type { Question } from '@japanize/core';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { useChoiceKeys } from '../hooks/useChoiceKeys';

export interface FlashAnswerProps {
  question: Question;
  revealed: boolean;
  romajiOf: (text: string) => string | undefined;
  onReveal: () => void;
  onGrade: (ok: boolean) => void;
  onSkip: () => void;
}

/** Flashcard: balik kartu, lalu nilai sendiri (tombol 1 = lupa, 2 = ingat). */
export function FlashAnswer({ question, revealed, romajiOf, onReveal, onGrade, onSkip }: FlashAnswerProps) {
  const toJapanese = question.direction === 'id-ja';
  const reveal = useRef<HTMLButtonElement>(null);
  useChoiceKeys(revealed ? 2 : 0, (position) => onGrade(position === 1));

  useEffect(() => {
    reveal.current?.focus();
  }, []);

  if (!revealed) {
    return (
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onSkip}>
          Skip
        </Button>
        <button
          ref={reveal}
          type="button"
          onClick={onReveal}
          className="btn-primary w-full rounded-xl py-3 text-sm font-semibold"
        >
          Show answer
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <output aria-label="Answer" className="surface-soft block space-y-1 rounded-xl p-4 text-center">
        {question.shown.map((answer) => (
          <span key={answer} className="block break-words">
            <span className="block font-jp text-xl font-semibold text-primary" lang={toJapanese ? 'ja' : 'id'}>
              {answer}
            </span>
            {toJapanese && romajiOf(answer) && <span className="block text-xs text-muted-foreground">{romajiOf(answer)}</span>}
          </span>
        ))}
      </output>
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => onGrade(false)}>
          I forgot
        </Button>
        <Button onClick={() => onGrade(true)}>I knew it</Button>
      </div>
    </div>
  );
}
