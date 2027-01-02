import type { DB } from '@japanize/database';
import * as grammar from '@japanize/grammar';
import { useTranslationSession } from '@japanize/hooks';
import { GRAMMAR_EXERCISE_LABEL, type GrammarPattern } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useState } from 'react';
import { AnchoredPrompt } from '../../../components/ui/AnchoredPrompt.js';
import { CookedTextInput } from '../../../components/ui/CookedTextInput.js';
import { useFireOnce } from '../../../hooks/useFireOnce.js';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../../../shared/lib/grammar.js';
import { inputModeManager } from '../../../shared/lib/inputModeManager.js';
import { useCliText } from '../../../shell/useCliText.js';
import { GrammarFeedback } from '../components/GrammarFeedback.js';
import {
  AnswerEcho,
  ExerciseHeader,
  GrammarSessionSummary,
  NoExamples,
  TranslatePrompt,
} from '../components/GrammarSessionParts.js';

export interface GrammarTranslateProps {
  db: DB;
  patterns: GrammarPattern[];
  params: GrammarParams;
  /** true selama kolom ketik aktif, supaya "/" "?" tidak membuka command pallete /help */
  setCapture: (capturing: boolean) => void;
  /** Use cooked mode for IME support (default: false for ink-text-input) */
  useCookedMode?: boolean;
  /** dipanggil sekali saat semua soal selesai, dengan seluruh jawaban sesi (dipakai onboarding) */
  onComplete?: (attempts: readonly grammar.GrammarAttempt[]) => void;
}

/**
 * Grammar Translate screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 * P2.3 — terjemahkan kalimat contoh (Indonesia -> Jepang atau Jepang -> Indonesia). Enter kosong = lewati.
 */
export function GrammarTranslate({
  db,
  patterns,
  params,
  setCapture,
  useCookedMode = false,
  onComplete,
}: GrammarTranslateProps): React.JSX.Element {
  const ui = useCliText();
  const direction = params.direction ?? 'id-ja';
  const [examples] = useState(() => grammar.pickExamples(patterns, { patternId: params.patternId, count: params.count }));
  const [value, setValue] = useState('');
  const [showCookedInput, setShowCookedInput] = useState(false);
  const session = useTranslationSession({
    patterns,
    examples,
    direction,
    canon: direction === 'id-ja' ? japaneseCanon() : undefined,
    onAttempt: (attempt) => persistAttempt(db, attempt),
  });

  useFireOnce(session.finished && session.attempts.length > 0, () => onComplete?.(session.attempts));

  useEffect(() => {
    setCapture(!session.finished && examples.length > 0);
    return () => setCapture(false);
  }, [session.finished, examples.length, setCapture]);

  useInput((input, key) => {
    // Saat cooked mode aktif, readline yang menangani tombol (Enter dikirim ke dua listener stdin).
    if (inputModeManager.isCookedMode) return;
    if (session.feedback && (key.return || input === ' ')) session.next();

    // When using cooked mode, activate it on Enter
    if (useCookedMode && !session.feedback && key.return && !showCookedInput) {
      setShowCookedInput(true);
    }
  });

  const label = GRAMMAR_EXERCISE_LABEL[direction === 'id-ja' ? 'translate-id-ja' : 'translate-ja-id'];

  if (examples.length === 0) return <NoExamples />;

  if (session.finished || !session.current) {
    return <GrammarSessionSummary title={`Terjemahan ${label}`} patterns={patterns} summary={session.summary} />;
  }

  const { current, pattern, feedback } = session;
  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <ExerciseHeader title={`Terjemahan ${label}`} index={session.index} total={session.total} patternTitle={pattern?.title} />
      <TranslatePrompt prompt={current.prompt} />

      {feedback ? (
        <>
          <AnswerEcho given={feedback.grade.given} />
          <GrammarFeedback attempt={feedback} />
          <Text dimColor>{ui.pressEnterContinue}</Text>
        </>
      ) : (
        <>
          {/* Spacer: sel input di bagian bawah area layar. */}
          <Box flexGrow={1} />
          {useCookedMode ? (
            <>
              <CookedTextInput
                label=""
                placeholder="Type translation..."
                onSubmit={(text) => {
                  session.submit(text);
                  setShowCookedInput(false);
                }}
                onCancel={() => {
                  setShowCookedInput(false);
                }}
                active={showCookedInput}
                useCursorHandoff={true}
              />
              {!showCookedInput && (
                <Box marginTop={1}>
                  <Text dimColor>{ui.enterInputIme}</Text>
                </Box>
              )}
            </>
          ) : (
            <>
              <AnchoredPrompt
                prefix={'\u276F '}
                value={value}
                onChange={setValue}
                onSubmit={(text) => {
                  session.submit(text);
                  setValue('');
                }}
              />
              <Box marginTop={1}>
                <Text dimColor>{ui.enterSendSkip}</Text>
              </Box>
            </>
          )}
        </>
      )}
    </Box>
  );
}
