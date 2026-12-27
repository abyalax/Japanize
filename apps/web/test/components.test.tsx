import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ComponentsPage } from '@/app/dev/ComponentsPage';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AnswerButton, ProgressBar } from '@/components/Practice';
import { TextInput } from '@/components/TextInput';
import { ThemeContext } from '@/lib/theme/context';

afterEach(cleanup);

describe('komponen', () => {
  it('Enter saat konversi IME tidak mengirim', () => {
    const onEnter = vi.fn();
    render(<TextInput aria-label="Answer" onEnter={onEnter} />);
    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onEnter).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it('AnswerButton yang sudah dinilai punya teks hasil dan nonaktif', () => {
    render(
      <AnswerButton number={1} state="incorrect">
        neko
      </AnswerButton>,
    );
    const button = screen.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Incorrect');
  });

  it('ProgressBar membatasi lebar 0..100%', () => {
    render(<ProgressBar label="Session" value={9} max={5} />);
    expect((screen.getByRole('progressbar').firstChild as HTMLElement).style.width).toBe('100%');
  });

  it('ConfirmDialog: fokus awal di batal, Esc membatalkan', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog title="T" message="M" cancelLabel="No" confirmLabel="Yes" onCancel={onCancel} onConfirm={() => {}} />);
    expect(document.activeElement?.textContent).toBe('No');
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('galeri ter-render; toggle dan pill berubah state', () => {
    render(
      <ThemeContext.Provider value={{ theme: 'light', setTheme: () => {} }}>
        <ComponentsPage />
      </ThemeContext.Provider>,
    );
    const toggle = screen.getByRole('switch', { name: 'Shuffle' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    const pill = screen.getByRole('button', { name: 'Lesson 2' });
    fireEvent.click(pill);
    expect(pill.getAttribute('aria-pressed')).toBe('true');
  });
});
