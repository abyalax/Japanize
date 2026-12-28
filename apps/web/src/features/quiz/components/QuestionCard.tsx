import { judgeChoice, kana, type Question } from '@japanize/core';
import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/Card';
import { Icon } from '@/components/icons';
import { AnswerButton, type AnswerState, BigPrompt } from '@/components/Practice';
import { useChoiceKeys } from '../hooks/useChoiceKeys';
import { Feedback } from './Feedback';

export interface QuestionCardProps {
  question: Question;
  showRomaji: boolean;
  /** null bila hint dimatikan */
  onHint: (() => string | null) | null;
  /** null bila audio dimatikan atau tidak ada suara ja-JP */
  speak: ((text: string) => void) | null;
  last: boolean;
  onAnswer: (position: number) => void;
  onNext: () => void;
  onExit: () => void;
}

/** Satu soal. Beri `key` per soal supaya pilihan dan hint ikut ter-reset. */
export function QuestionCard({ question, showRomaji, onHint, speak, last, onAnswer, onNext, onExit }: QuestionCardProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const answered = picked !== null;
  const japanesePrompt = question.direction === 'ja-id';
  const isCorrect = (position: number) => judgeChoice(question, position).kind === 'correct';

  const choose = (position: number) => {
    if (answered) return;
    setPicked(position);
    onAnswer(position);
  };
  useChoiceKeys(question.choices.length, choose);

  useEffect(() => {
    if (answered) next.current?.focus();
  }, [answered]);

  const stateOf = (position: number): AnswerState => {
    if (!answered) return 'idle';
    if (isCorrect(position)) return 'correct';
    return position === picked ? 'incorrect' : 'dimmed';
  };
  const romajiOf = (text: string) => (showRomaji ? (kana.toRomaji(text) ?? undefined) : undefined);
  // arah id-ja: suara baru tersedia setelah menjawab, supaya tidak membocorkan jawaban
  const spoken = japanesePrompt ? question.prompt : answered ? question.shown[0] : undefined;

  return (
    <Card className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Select the correct meaning / reading</p>
        {speak && spoken && (
          <button
            type="button"
            onClick={() => speak(spoken)}
            className="btn-secondary flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
          >
            <Icon name="sound" size={16} />
            Listen
          </button>
        )}
      </div>

      <div className="text-center">
        <BigPrompt
          prompt={question.prompt}
          lang={japanesePrompt ? 'ja' : 'id'}
          note={japanesePrompt ? romajiOf(question.prompt) : undefined}
        />
        {hint ? (
          <p className="surface-soft inline-block rounded-lg px-3 py-1.5 text-xs">{hint}</p>
        ) : (
          onHint &&
          !answered && (
            <button
              type="button"
              onClick={() => setHint(onHint())}
              className="text-xs font-medium text-muted-foreground underline underline-offset-4"
            >
              Show hint
            </button>
          )
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.choices.map((choice, position) => (
          <AnswerButton key={choice} number={position + 1} state={stateOf(position)} onClick={() => choose(position)}>
            <span lang={japanesePrompt ? 'id' : 'ja'}>{choice}</span>
            {!japanesePrompt && romajiOf(choice) && (
              <span className="mt-0.5 block text-xs text-muted-foreground">{romajiOf(choice)}</span>
            )}
          </AnswerButton>
        ))}
      </div>

      {answered && <Feedback question={question} correct={isCorrect(picked)} showRomaji={showRomaji} />}

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onExit}
          className="text-xs font-medium text-muted-foreground underline-offset-4 hover:underline"
        >
          ← Exit Session
        </button>
        {answered && (
          <button ref={next} type="button" onClick={onNext} className="btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold">
            {last ? 'See Results' : 'Next Question'}
          </button>
        )}
      </div>
    </Card>
  );
}
