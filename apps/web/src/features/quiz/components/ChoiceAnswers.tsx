import { judgeChoice, type Question, type Result } from '@japanize/core';
import { AnswerButton, type AnswerState } from '@/components/Practice';
import { useChoiceKeys } from '../hooks/useChoiceKeys';

export interface ChoiceAnswersProps {
  question: Question;
  /** undefined selama belum dijawab */
  result: Result | undefined;
  romajiOf: (text: string) => string | undefined;
  onChoose: (position: number) => void;
}

export function ChoiceAnswers({ question, result, romajiOf, onChoose }: ChoiceAnswersProps) {
  const toJapanese = question.direction === 'meaning-ja';
  const choose = (position: number) => {
    if (!result) onChoose(position);
  };
  useChoiceKeys(question.choices.length, choose);

  const stateOf = (choice: string, position: number): AnswerState => {
    if (!result) return 'idle';
    if (judgeChoice(question, position).kind === 'correct') return 'correct';
    return choice === result.given ? 'incorrect' : 'dimmed';
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {question.choices.map((choice, position) => (
        <AnswerButton key={choice} number={position + 1} state={stateOf(choice, position)} onClick={() => choose(position)}>
          <span lang={toJapanese ? 'ja' : 'id'}>{choice}</span>
          {toJapanese && romajiOf(choice) && (
            <span className="mt-0.5 block text-xs text-muted-foreground">{romajiOf(choice)}</span>
          )}
        </AnswerButton>
      ))}
    </div>
  );
}
