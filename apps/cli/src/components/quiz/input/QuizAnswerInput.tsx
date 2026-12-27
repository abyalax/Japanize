import { type AnswerInputProps, QuizChoiceInput, QuizFlashInput, QuizTypedInput } from '.';

export function QuizAnswerInput({ question, mode, ...rest }: AnswerInputProps): React.JSX.Element {
  const effective = mode === 'choice' && question.choices.length === 0 ? 'type' : mode;
  if (effective === 'choice') return <QuizChoiceInput question={question} {...rest} />;
  if (effective === 'flash') return <QuizFlashInput question={question} {...rest} />;
  return <QuizTypedInput question={question} {...rest} />;
}
