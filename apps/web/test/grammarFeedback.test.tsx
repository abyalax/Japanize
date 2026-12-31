import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GrammarFeedback } from '@/features/grammar/components/GrammarFeedback';

const marks = () => [...screen.getByRole('status').querySelectorAll('mark')].map((mark) => mark.textContent);
const show = (given: string, expected: string) =>
  render(<GrammarFeedback grade={{ verdict: 'wrong', given, expected, message: '' }} last onNext={() => {}} />);

describe('GrammarFeedback', () => {
  afterEach(cleanup);

  it('menyorot huruf yang berbeda pada jawaban dan kunci', () => {
    show('わたしはあきます', 'わたしはおきます');
    expect(marks()).toEqual(['あ', 'お']);
    expect(screen.getByRole('status').textContent).toContain('Your answer: わたしはあきます');
  });

  it('tidak menyorot jawaban berbahasa Indonesia', () => {
    show('saya tidur', 'saya bangun');
    expect(marks()).toEqual([]);
  });
});
