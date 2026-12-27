import type { Question } from '@japanize/core';
import { HINT_WORDS, NO_WORDS, QUIZ_HELP, SKIP_WORDS, STOP_WORDS, YES_WORDS } from '../../../shared/lib/quiz';
import { parseChoice } from '../components';
import { runCommand } from './controlFor';
import { note, recordResult } from './recordQuiz';
import type { DriveState, Mode } from './types';

export function handleTyped(s: DriveState, position: number, text: string, low: string): void {
  if (!text) return;
  if (HINT_WORDS.has(low)) {
    note(s, position, 'hint', { text: s.run.hint() });
  } else if (SKIP_WORDS.has(low)) {
    note(s, position, 'skip');
    recordResult(s, s.run.skip());
  } else if (STOP_WORDS.has(low)) {
    note(s, position, 'stop');
    s.stopped = true;
  } else if (low === '/help' || low === '/?') {
    note(s, position, 'notice', { text: QUIZ_HELP });
  } else if (text.startsWith('/')) {
    note(s, position, 'notice', { text: 'Perintah quiz: /hint /skip /stop /help' });
  } else {
    note(s, position, 'answer', { input: text });
    recordResult(s, s.run.submit(text));
  }
}

export function handleChoice(s: DriveState, q: Question, position: number, text: string, low: string): void {
  if (!low) return;
  if (SKIP_WORDS.has(low)) {
    note(s, position, 'skip');
    recordResult(s, s.run.skip());
    return;
  }
  if (STOP_WORDS.has(low)) {
    note(s, position, 'stop');
    s.stopped = true;
    return;
  }
  const index = parseChoice(low, q.choices.length);
  if (index === null) {
    const last = String.fromCharCode('a'.charCodeAt(0) + q.choices.length - 1);
    note(s, position, 'notice', {
      text: `Ketik angka 1-${q.choices.length} (atau huruf a-${last}); /skip atau /stop.`,
    });
    return;
  }
  note(s, position, 'choice', { input: text, picked: q.choices[index] });
  recordResult(s, s.run.submitChoice(index));
}

export function handleReveal(s: DriveState, q: Question, position: number, low: string): void {
  if (STOP_WORDS.has(low)) {
    note(s, position, 'stop');
    s.stopped = true;
  } else if (SKIP_WORDS.has(low)) {
    note(s, position, 'skip');
    recordResult(s, s.run.skip());
  } else if (!s.revealed) {
    s.revealed = true;
    note(s, position, 'reveal', { answer: [...q.shown] });
  } else if (YES_WORDS.has(low)) {
    note(s, position, 'grade', { remembered: true });
    recordResult(s, s.run.grade(true));
  } else if (NO_WORDS.has(low)) {
    note(s, position, 'grade', { remembered: false });
    recordResult(s, s.run.grade(false));
  } else {
    note(s, position, 'notice', { text: 'Ketik y (ingat) atau n (belum).' });
  }
}

export async function handleInput(s: DriveState, q: Question, mode: Mode, position: number, text: string): Promise<void> {
  const low = text.toLowerCase();

  if (text.startsWith(':') && text.length > 1) {
    await runCommand(s, position, text);
    return;
  }
  // Saat di-pause kotak jawaban disembunyikan (Quiz.tsx): input biasa tidak sampai ke soal.
  if (s.paused) {
    note(s, position, 'notice', { text: 'Quiz di-pause. Gunakan :resume untuk melanjutkan.' });
    return;
  }

  switch (mode) {
    case 'type':
      handleTyped(s, position, text, low);
      return;
    case 'choice':
      handleChoice(s, q, position, text, low);
      return;
    default:
      handleReveal(s, q, position, low);
  }
}
