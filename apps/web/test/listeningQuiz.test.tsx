import { LISTENING_TEXT } from '@japanize/i18n';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListeningQuiz } from '@/features/listening/screens/ListeningQuiz';

describe('listening quiz', () => {
  it('locks each answer and shows the score after the last one', () => {
    const text = LISTENING_TEXT.en;
    const track = {
      id: 't',
      book: 1,
      number: 4,
      file: 't.mp3',
      questions: [
        { text: 'a', answer: true },
        { text: 'b', answer: false },
      ],
    };
    render(<ListeningQuiz track={track} text={text} />);
    const [first, second] = screen.getAllByRole('button', { name: `○ ${text.isTrue}` });
    fireEvent.click(first);
    expect(first).toHaveProperty('disabled', true);
    fireEvent.click(second);
    expect(screen.getByText(`${text.incorrect}: ×`)).toBeTruthy();
    expect(screen.getByText(`${text.score} 1/2`)).toBeTruthy();
  });
});
