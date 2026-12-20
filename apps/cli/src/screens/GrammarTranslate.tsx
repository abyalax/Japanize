import type { DB } from '@japanize/database';
import * as grammar from '@japanize/grammar';
import { useTranslationSession } from '@japanize/hooks';
import { GRAMMAR_EXERCISE_LABEL, type GrammarPattern } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { AnchoredPrompt } from '../components/AnchoredPrompt.js';
import { CookedTextInput } from '../components/CookedTextInput.js';
import { GrammarFeedback, GrammarSummary } from '../components/GrammarFeedback.js';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../lib/grammar.js';
import { inputModeManager } from '../lib/inputModeManager.js';
import { PALETTE } from '../lib/theme.js';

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

  const completed = useRef(false);
  useEffect(() => {
    if (!session.finished || completed.current || session.attempts.length === 0) return;
    completed.current = true;
    onComplete?.(session.attempts);
  }, [session.finished, session.attempts, onComplete]);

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

  if (examples.length === 0) {
    return (
      <Box paddingX={1}>
        <Text color={PALETTE.warn}>Tidak ada soal untuk dipilih. Cek /patterns.</Text>
      </Box>
    );
  }

  if (session.finished || !session.current) {
    const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text bold color={PALETTE.accent}>
          Terjemahan {label}
        </Text>
        <GrammarSummary summary={session.summary} patternTitles={titles} />
      </Box>
    );
  }

  const { current, pattern, feedback } = session;
  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <Text bold color={PALETTE.accent}>
        Terjemahan {label}{' '}
        <Text dimColor>
          {session.index + 1}/{session.total}
        </Text>
        {pattern && <Text dimColor> — {pattern.title}</Text>}
      </Text>

      <Box marginTop={1}>
        <Text>
          Terjemahkan: <Text bold>{current.prompt}</Text>
        </Text>
      </Box>

      {feedback ? (
        <>
          <Box marginTop={1}>
            <Text>
              Jawabanmu: <Text bold>{feedback.grade.given || '(kosong)'}</Text>
            </Text>
          </Box>
          <GrammarFeedback attempt={feedback} />
          <Text dimColor>Enter untuk lanjut.</Text>
        </>
      ) : (
        <>
          {/* Spacer: sel input selalu di bagian bawah area layar (lihat lib/layout.ts). */}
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
                  <Text dimColor>Enter untuk input (IME-friendly) · Esc keluar</Text>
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
                trailingLines={2}
              />
              <Box marginTop={1}>
                <Text dimColor>Enter kirim (kosong = lewati) · Esc keluar</Text>
              </Box>
            </>
          )}
        </>
      )}
    </Box>
  );
}
