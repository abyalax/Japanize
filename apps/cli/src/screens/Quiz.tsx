/**
 * Layar quiz (P1.4 Answer feedback): soal, input jawaban (ketik / pilihan ganda / flashcard),
 * verdict per soal, dan ringkasan akhir. Port dari kosakata/render/question.py + summary.py
 * dan loop interaktif di shell/commands/quiz.py. Logika sesi ada di useQuiz (@japanize/hooks).
 *
 * Design system: docs/ui/cli-ui-design-systems.md
 * - Japanese vocabulary: lavender (magenta)
 * - Indonesian translations: cyan
 * - Commands: gold (yellow)
 * - Primary accents: blue
 */

import type { Question, QuizConfig, QuizRun, QuizStats, Result } from '@japanize/core';
import { type LastAnswer, type QuizOutcome, type QuizState, useQuiz } from '@japanize/hooks';
import { DIRECTION_LABEL, MODE_LABEL, type QuizSessionSummary } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { AnchoredPrompt } from '../components/AnchoredPrompt.js';
import { type CliCtx, registry } from '../lib/commands.js';
import { accuracyVerdict, describeFeedback, fmtNumber, fmtSeconds, shownAnswer, type Tone } from '../lib/format.js';

const STOP_WORDS = new Set(['/stop', '/quit', '/exit', '/q']);
const SKIP_WORDS = new Set(['/skip', '/s', 'skip']);
const HINT_WORDS = new Set(['?', '/hint', '/h']);

const QUIZ_HELP = 'Perintah quiz: ? atau /hint = petunjuk · /skip = lewati · /stop = hentikan (Esc juga menghentikan).';

const TONE_COLOR: Record<Tone, string> = { ok: 'green', warn: 'yellow', err: 'red' };

// Design system color mapping
const promptColor = (q: Question): string => (q.direction === 'id-ja' ? 'cyan' : 'magenta');
const answerColor = (q: Question): string => (q.direction === 'id-ja' ? 'magenta' : 'cyan');

export interface QuizScreenProps {
  questions: readonly Question[];
  config: QuizConfig;
  stats: QuizStats;
  /** dipanggil sekali saat sesi berakhir (simpan ke database, catat kata salah) */
  onFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  onExit: () => void;
  /** ulangi kata yang salah dari ringkasan akhir */
  onRetry: (wrong: Question[]) => void;
  /** context untuk menjalankan perintah command palette */
  ctx: CliCtx;
}

export function Quiz({ questions, config, stats, onFinish, onExit, onRetry, ctx }: QuizScreenProps): React.JSX.Element {
  const quiz = useQuiz({ questions, config, stats, onFinish });
  const [notice, setNotice] = useState<{ position: number; text: string } | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandValue, setCommandValue] = useState('/');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const allCommands = useMemo(() => registry.commands(), []);

  const suggestions = useMemo(() => {
    const input = commandValue.replace(/^[/:]/, '').toLowerCase();
    if (!input) return allCommands.slice(0, 5);

    return allCommands
      .filter(
        (cmd) =>
          cmd.name.toLowerCase().includes(input) ||
          cmd.aliases.some((alias) => alias.toLowerCase().includes(input)) ||
          cmd.summary.toLowerCase().includes(input),
      )
      .slice(0, 5);
  }, [commandValue, allCommands]);

  const selectedCommand = suggestions[selectedIndex] || null;

  useInput(
    (input, key) => {
      if (commandPaletteOpen) {
        if (key.escape) {
          setCommandPaletteOpen(false);
          setCommandValue('/');
          setSelectedIndex(0);
          return;
        }
        if (key.tab && suggestions.length > 0) {
          const cmd = suggestions[selectedIndex];
          setCommandValue(`/${cmd.name} `);
          setSelectedIndex(0);
          return;
        }
        if (key.upArrow) {
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
          return;
        }
        if (key.downArrow) {
          setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
          return;
        }
        return;
      }

      if (!quiz.finished) {
        if (key.escape) quiz.stop();
        if (input === '/' || input === ':') {
          setCommandPaletteOpen(true);
          return;
        }
        return;
      }
      const canRetry = quiz.wrongQuestions.length > 0;
      if (key.escape || input.toLowerCase() === 'n') onExit();
      else if (canRetry && (key.return || input.toLowerCase() === 'y')) onRetry(quiz.wrongQuestions);
      else if (key.return) onExit();
    },
    { isActive: true },
  );

  // Reset selection when suggestions change
  useEffect(() => {
    setSelectedIndex(0);
  }, [suggestions]);

  const handleCommandSubmit = (line: string) => {
    setCommandPaletteOpen(false);
    setCommandValue('/');
    setSelectedIndex(0);
    if (line.trim() === '/' || line.trim() === '') return;
    registry.dispatch(ctx, line).catch((err: Error) => setNotice({ position: quiz.position, text: `Error: ${err.message}` }));
  };

  const current = quiz.current;
  const shownNotice = notice && notice.position === quiz.position ? notice.text : null;

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <Text bold color="blue">
        Quiz{' '}
        <Text dimColor>
          — {DIRECTION_LABEL[config.direction]} · {MODE_LABEL[config.mode]} · {quiz.total} soal
        </Text>
      </Text>

      {quiz.last && <Feedback last={quiz.last} />}

      {commandPaletteOpen && (
        <Box flexDirection="column" marginTop={1}>
          <Box borderStyle="round" borderColor="blue" paddingX={1}>
            <Text color="blue">{'\u276F '}</Text>
            <TextInput value={commandValue} onChange={setCommandValue} onSubmit={handleCommandSubmit} />
            <Text dimColor> (Esc untuk batal, Tab untuk autocomplete)</Text>
          </Box>
          {suggestions.length > 0 && (
            <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor="blue">
              {suggestions.map((cmd, index) => (
                <Box key={cmd.name}>
                  <Text>
                    <Text color={index === selectedIndex ? 'white' : 'gray'}>{index === selectedIndex ? '› ' : '  '}</Text>
                    <Text bold color="yellow">
                      /{cmd.name}
                    </Text>
                    {cmd.aliases.length > 0 && (
                      <Text color="gray">
                        {' ('}
                        {cmd.aliases.join(', ')}
                        {')'}
                      </Text>
                    )}
                  </Text>
                  <Text dimColor> — {cmd.summary}</Text>
                </Box>
              ))}
            </Box>
          )}
          {selectedCommand && (
            <Box paddingX={1} marginTop={1}>
              <Text color="cyan">{selectedCommand.usage}</Text>
            </Box>
          )}
        </Box>
      )}

      {quiz.finished && quiz.summary ? (
        <Summary quiz={quiz} summary={quiz.summary} />
      ) : (
        current &&
        !commandPaletteOpen && (
          <Box flexDirection="column" marginTop={1} flexGrow={1}>
            <Text dimColor>
              {quiz.total} soal · {DIRECTION_LABEL[config.direction]} · pelajaran{' '}
              {config.lessons ? config.lessons.join(',') : 'semua'} · {MODE_LABEL[config.mode]}
            </Text>
            <Text dimColor>? hint /skip lewati /stop selesai /command buka command palette</Text>
            <QuestionView question={current} position={quiz.position} total={quiz.total} />
            {shownNotice && <Text color="yellow">{`  ${shownNotice}`}</Text>}
            {/* Spacer: jawaban selalu di bagian bawah area layar (lihat lib/layout.ts). */}
            <Box flexGrow={1} />
            <AnswerInput
              key={quiz.position}
              question={current}
              mode={config.mode}
              quiz={quiz}
              notify={(text) => setNotice({ position: quiz.position, text })}
            />
          </Box>
        )
      )}
    </Box>
  );
}

// --------------------------------------------------------------------------------------
// Soal & umpan balik
// --------------------------------------------------------------------------------------
function QuestionView({ question, position, total }: { question: Question; position: number; total: number }): React.JSX.Element {
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box flexDirection="column" borderStyle="round" borderColor="blue" paddingX={2} paddingY={1}>
        <Box justifyContent="center">
          <Text dimColor>
            Soal {position}/{total}
          </Text>
        </Box>
        <Box justifyContent="center" marginTop={1}>
          <Text bold color={promptColor(question)}>
            {question.prompt}
          </Text>
        </Box>
        <Box justifyContent="center" marginTop={1}>
          <Text dimColor>{DIRECTION_LABEL[question.direction]}</Text>
        </Box>
      </Box>
    </Box>
  );
}

function Feedback({ last }: { last: LastAnswer }): React.JSX.Element {
  const f = describeFeedback(last.result, last.streak);
  return (
    <Box marginTop={1}>
      <Text>
        {'  '}
        <Text bold color={TONE_COLOR[f.tone]}>
          {f.label}
        </Text>
        {f.detail}
      </Text>
    </Box>
  );
}

// --------------------------------------------------------------------------------------
// Input jawaban per mode
// --------------------------------------------------------------------------------------
interface AnswerInputProps {
  question: Question;
  mode: QuizConfig['mode'];
  quiz: QuizState;
  notify: (text: string) => void;
}

function AnswerInput({ question, mode, quiz, notify }: AnswerInputProps): React.JSX.Element {
  // Mode pilihan ganda tanpa pengecoh yang cukup -> ketik (sama seperti versi Python).
  const effective = mode === 'choice' && question.choices.length === 0 ? 'type' : mode;
  if (effective === 'choice') return <ChoiceInput question={question} quiz={quiz} notify={notify} />;
  if (effective === 'flash') return <FlashInput question={question} quiz={quiz} notify={notify} />;
  return <TypedInput question={question} quiz={quiz} notify={notify} />;
}

function Prompt({
  label,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
}): React.JSX.Element {
  return <AnchoredPrompt prefix={`${label} \u276F `} value={value} onChange={onChange} onSubmit={onSubmit} />;
}

type InputProps = Pick<AnswerInputProps, 'question' | 'quiz' | 'notify'>;

function TypedInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const label = question.direction === 'id-ja' ? 'jawab (Jepang)' : 'jawab (Indonesia)';

  const submit = (raw: string) => {
    const text = raw.trim();
    setValue('');
    if (!text) return;
    const low = text.toLowerCase();
    if (HINT_WORDS.has(low)) {
      const hint = quiz.requestHint();
      notify(hint ? `hint: ${hint}` : 'hint dimatikan.');
    } else if (SKIP_WORDS.has(low)) quiz.skip();
    else if (STOP_WORDS.has(low)) quiz.stop();
    else if (low === '/help' || low === '/?') notify(QUIZ_HELP);
    else if (text.startsWith('/')) notify('Perintah quiz: /hint /skip /stop /help');
    else quiz.submit(text);
  };
  return <Prompt label={label} value={value} onChange={setValue} onSubmit={submit} />;
}

/** "3" atau "c" -> indeks 0-based; null bila di luar pilihan. */
export function parseChoice(raw: string, n: number): number | null {
  if (/^\d+$/.test(raw)) {
    const num = Number(raw);
    return num >= 1 && num <= n ? num - 1 : null;
  }
  if (raw.length === 1 && raw >= 'a' && raw < String.fromCharCode('a'.charCodeAt(0) + n)) {
    return raw.charCodeAt(0) - 'a'.charCodeAt(0);
  }
  return null;
}

function ChoiceInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const n = question.choices.length;

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (!low) return;
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (STOP_WORDS.has(low)) return quiz.stop();
    const index = parseChoice(low, n);
    if (index === null) {
      notify(`Ketik angka 1-${n} (atau huruf a-${String.fromCharCode('a'.charCodeAt(0) + n - 1)}); /skip atau /stop.`);
      return;
    }
    quiz.submitChoice(index);
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      {question.choices.map((option) => (
        <Text key={option}>
          {'  '}
          <Text color="yellow">{question.choices.indexOf(option) + 1}</Text>
          {'  '}
          <Text color={answerColor(question)}>{option}</Text>
        </Text>
      ))}
      <Prompt label="pilih" value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}

function FlashInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [revealed, setRevealed] = useState(false);
  const [value, setValue] = useState('');

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (STOP_WORDS.has(low)) return quiz.stop();
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (!revealed) return setRevealed(true);
    if (['y', 'ya', '1'].includes(low)) return quiz.grade(true);
    if (['n', 't', 'tidak', '0'].includes(low)) return quiz.grade(false);
    notify('Ketik y (ingat) atau n (belum).');
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      {revealed && (
        <Text>
          <Text dimColor>{'  jawaban: '}</Text>
          <Text color={answerColor(question)}>{shownAnswer(question)}</Text>
        </Text>
      )}
      <Prompt label={revealed ? 'ingat? (y/n)' : 'Enter = lihat jawaban'} value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}

// --------------------------------------------------------------------------------------
// Ringkasan akhir (P1.4.2)
// --------------------------------------------------------------------------------------
function Row({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <Box>
      <Box width={16}>
        <Text dimColor>{label}</Text>
      </Box>
      <Text>{children}</Text>
    </Box>
  );
}

function Summary({ quiz, summary }: { quiz: QuizState; summary: QuizSessionSummary }): React.JSX.Element {
  const title = quiz.stopped && summary.total < quiz.total ? 'Quiz dihentikan' : 'Quiz selesai';
  const wrong = quiz.results.filter((r: Result) => r.verdict !== 'correct' && r.verdict !== 'close');
  const canRetry = wrong.length > 0;
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box flexDirection="column" borderStyle="round" borderColor="blue" paddingX={2} paddingY={1} alignSelf="flex-start">
        <Text bold color="blue">
          {title}
        </Text>
        <Box flexDirection="column" marginTop={1}>
          <Row label="Skor">
            <Text color="blue">
              {fmtNumber(summary.points)} / {summary.total}
            </Text>
          </Row>
          <Row label="Akurasi">
            <Text color={summary.accuracy >= 70 ? 'green' : 'yellow'}>{summary.accuracy.toFixed(0)}%</Text>
          </Row>
          <Row label="Rincian">
            <Text color="green">{summary.correct} benar</Text>
            {'  ·  '}
            <Text color="yellow">{summary.close} hampir</Text>
            {'  ·  '}
            <Text color="red">{summary.wrong} salah</Text>
            {'  ·  '}
            <Text dimColor>{summary.skipped} lewat</Text>
          </Row>
          <Row label="Waktu">
            {fmtSeconds(summary.seconds)} (rata-rata {summary.average.toFixed(1)}s / soal)
          </Row>
          <Row label="Streak terbaik">{summary.bestStreak}</Row>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>{accuracyVerdict(summary.accuracy)}</Text>
        </Box>
      </Box>

      {canRetry && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold color="blue">
            Kata yang perlu diulang
          </Text>
          <Box marginTop={1}>
            <Text dimColor>{'  Soal           Jawaban'}</Text>
            <Text dimColor>{' ' + '\u2500'.repeat(60)}</Text>
          </Box>
          {wrong.map((r) => (
            <Text key={r.question.prompt}>
              {'  '}
              <Text color={promptColor(r.question)}>{r.question.prompt}</Text>
              <Text dimColor>{'  '}</Text>
              <Text color={answerColor(r.question)}>{shownAnswer(r.question)}</Text>
            </Text>
          ))}
        </Box>
      )}

      <Box marginTop={1}>
        <Text dimColor>
          {canRetry
            ? `Ulangi ${wrong.length} kata yang salah sekarang? [y/N] \u276F `
            : 'Enter atau Esc untuk kembali ke dashboard.'}
        </Text>
      </Box>
    </Box>
  );
}
