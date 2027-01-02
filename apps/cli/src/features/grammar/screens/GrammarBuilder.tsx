import type { DB } from '@japanize/database';
import * as grammar from '@japanize/grammar';
import { useSentenceBuilder } from '@japanize/hooks';
import type { GrammarPattern } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { useEffect, useState } from 'react';
import { INACTIVE_GRAMMAR } from '../../../commands/inactiveControls.js';
import type { GrammarControls } from '../../../commands/types.js';
import { AnchoredPrompt } from '../../../components/ui/AnchoredPrompt.js';
import { useFireOnce } from '../../../hooks/useFireOnce.js';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../../../shared/lib/grammar.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';
import { BuilderSuggestions } from '../components/BuilderSuggestions.js';
import { GrammarFeedback, VERDICT_COLOR } from '../components/GrammarFeedback.js';
import { ExerciseHeader, GrammarSessionSummary, NoExamples, TranslatePrompt } from '../components/GrammarSessionParts.js';
import { useBuilderInput } from '../hooks/useBuilderInput.js';

export interface GrammarBuilderProps {
  db: DB;
  patterns: GrammarPattern[];
  params: GrammarParams;
  /** command palette sedang terbuka: tombol 1-9/u/c/h/s/Enter milik palette, bukan sesi */
  paletteOpen?: boolean;
  /** kontrol untuk subperintah /build (mis. /build hint); diisi selama sesi tampil */
  controls?: React.RefObject<GrammarControls>;
  /** dipanggil sekali saat semua soal selesai, dengan seluruh jawaban sesi (dipakai onboarding) */
  onComplete?: (attempts: readonly grammar.GrammarAttempt[]) => void;
}

/**
 * Grammar Builder screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 * P2.2 — susun potongan kata menjadi kalimat Jepang. Kontrol: 1-9 pilih, u/Backspace undo, c clear, h hint, Enter kirim, s lewati.
 */
export function GrammarBuilder({
  db,
  patterns,
  params,
  paletteOpen = false,
  controls,
  onComplete,
}: GrammarBuilderProps): React.JSX.Element {
  const ui = useCliText();
  const [examples] = useState(() => grammar.pickExamples(patterns, { patternId: params.patternId, count: params.count }));
  const session = useSentenceBuilder({
    patterns,
    examples,
    canon: japaneseCanon(),
    onAttempt: (attempt) => persistAttempt(db, attempt),
  });
  const builderInput = useBuilderInput(
    {
      pieces: session.current?.pieces ?? [],
      feedback: !!session.feedback,
      finished: session.finished,
      pick: session.pick,
      clear: session.clear,
      undo: session.undo,
      hint: session.hint,
      skip: session.skip,
      submit: () => {
        session.submit();
      },
      next: session.next,
    },
    paletteOpen,
  );

  useFireOnce(session.finished && session.attempts.length > 0, () => onComplete?.(session.attempts));

  // Sambungkan kontrol subperintah (/build hint, ...) ke sesi ini; lepas saat layar ditutup.
  useEffect(() => {
    if (!controls) return;
    controls.current = {
      isActive: () => !session.finished && !session.feedback && session.current !== null,
      hint: session.hint,
      skip: session.skip,
      undo: session.undo,
      clear: session.clear,
    };
    return () => {
      controls.current = INACTIVE_GRAMMAR;
    };
  }, [controls, session]);

  if (examples.length === 0) return <NoExamples />;

  if (session.finished || !session.current) {
    return <GrammarSessionSummary title="Susun kalimat" patterns={patterns} summary={session.summary} />;
  }

  const { current, pattern, arrangement, feedback, lastGrade } = session;
  const textOf = new Map(current.pieces.map((p) => [p.id, p.text] as const));
  const placed = new Set(arrangement);

  return (
    <Box flexDirection="column" paddingX={1}>
      <ExerciseHeader title="Susun kalimat" index={session.index} total={session.total} patternTitle={pattern?.title} />
      <TranslatePrompt prompt={current.prompt} />

      <Box marginTop={1} flexDirection="column">
        <Text dimColor>{ui.pieces}</Text>
        <Box flexWrap="wrap">
          {current.pieces.map((piece, i) => {
            const isUsed = placed.has(piece.id);
            const isHint = session.hintPieceId === piece.id;
            return (
              <Box key={piece.id} marginRight={2}>
                <Text dimColor={isUsed} color={isHint ? PALETTE.warn : undefined} bold={isHint} strikethrough={isUsed}>
                  [{i + 1}] {piece.text}
                </Text>
              </Box>
            );
          })}
        </Box>
      </Box>

      <Box marginTop={1}>
        <Text>{ui.yourSentence}</Text>
        {arrangement.length === 0 ? (
          <Text dimColor>{ui.emptyParen}</Text>
        ) : (
          arrangement.map((id, pos) => {
            const wrongPos = feedback && lastGrade && lastGrade.misplaced.includes(pos);
            const color = feedback ? (wrongPos ? PALETTE.err : PALETTE.ok) : undefined;
            return (
              <Text key={id} color={color} bold>
                {textOf.get(id)}{' '}
              </Text>
            );
          })
        )}
      </Box>

      {!feedback && (
        <>
          <AnchoredPrompt
            prefix="Jawaban (kana/romaji) ❯ "
            value={builderInput.value}
            onChange={builderInput.setValue}
            onSubmit={builderInput.onSubmit}
            focus={!paletteOpen && !session.finished}
          />
          <BuilderSuggestions items={builderInput.suggestions} selectedIndex={builderInput.selectedIndex} />
        </>
      )}

      {session.offTrack && !feedback && <Text color={PALETTE.warn}>{ui.buildDrift}</Text>}

      {feedback ? (
        <>
          <GrammarFeedback attempt={feedback} />
          <Text color={VERDICT_COLOR[feedback.grade.verdict]} dimColor>
            Enter untuk lanjut.
          </Text>
        </>
      ) : (
        <Box marginTop={1} flexDirection="column">
          <Text dimColor>
            1-9 pilih · Enter susun/kirim · ↑↓ pilih saran · Tab lengkapi · u undo · c kosongkan · h petunjuk · s lewati
          </Text>
          <Text dimColor>{session.complete ? 'Enter kirim · ' : ''}Esc keluar</Text>
        </Box>
      )}
    </Box>
  );
}
