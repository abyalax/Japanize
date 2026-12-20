import { type AnswerInputProps, QuizChoiceInput, QuizFlashInput, QuizTypedInput } from '.';

export function QuizAnswerInput({ question, mode, quiz, notify }: AnswerInputProps): React.JSX.Element {
  const effective = mode === 'choice' && question.choices.length === 0 ? 'type' : mode;
  if (effective === 'choice') return <QuizChoiceInput question={question} quiz={quiz} notify={notify} />;
  if (effective === 'flash') return <QuizFlashInput question={question} quiz={quiz} notify={notify} />;
  return <QuizTypedInput question={question} quiz={quiz} notify={notify} />;
}
