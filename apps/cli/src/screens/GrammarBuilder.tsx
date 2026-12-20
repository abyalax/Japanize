import type { DB } from '@japanize/database';
import * as grammar from '@japanize/grammar';
import { useSentenceBuilder } from '@japanize/hooks';
import type { GrammarPattern } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { GrammarControls } from '../command/types.js';
import { GrammarFeedback, GrammarSummary, VERDICT_COLOR } from '../components/GrammarFeedback.js';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../lib/grammar.js';
import { PALETTE } from '../lib/theme.js';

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

const INACTIVE_GRAMMAR: GrammarControls = {
  isActive: () => false,
  hint: () => {},
  skip: () => {},
  undo: () => {},
  clear: () => {},
};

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
  const [examples] = useState(() => grammar.pickExamples(patterns, { patternId: params.patternId, count: params.count }));
  const session = useSentenceBuilder({
    patterns,
    examples,
    canon: japaneseCanon(),
    onAttempt: (attempt) => persistAttempt(db, attempt),
  });

  const completed = useRef(false);
  useEffect(() => {
    if (!session.finished || completed.current || session.attempts.length === 0) return;
    completed.current = true;
    onComplete?.(session.attempts);
  }, [session.finished, session.attempts, onComplete]);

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

  useInput((input, key) => {
    if (paletteOpen || session.finished) return;
    if (session.feedback) {
      if (key.return || input === ' ') session.next();
      return;
    }
    if (/^[1-9]$/.test(input)) {
      const piece = session.current?.pieces[Number(input) - 1];
      if (piece) session.pick(piece.id);
    } else if (key.backspace || key.delete || input === 'u') session.undo();
    else if (input === 'c') session.clear();
    else if (input === 'h') session.hint();
    else if (input === 's') session.skip();
    else if (key.return) session.submit();
  });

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
          Susun kalimat
        </Text>
        <GrammarSummary summary={session.summary} patternTitles={titles} />
      </Box>
    );
  }

  const { current, pattern, arrangement, feedback, lastGrade } = session;
  const textOf = new Map(current.pieces.map((p) => [p.id, p.text] as const));
  const placed = new Set(arrangement);

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Susun kalimat{' '}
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

      <Box marginTop={1} flexDirection="column">
        <Text dimColor>Potongan:</Text>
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
        <Text>Susunanmu: </Text>
        {arrangement.length === 0 ? (
          <Text dimColor>(kosong)</Text>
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

      {session.offTrack && !feedback && (
        <Text color={PALETTE.warn}>Susunan sudah menyimpang dari kunci — tekan u (undo) atau c (kosongkan).</Text>
      )}

      {feedback ? (
        <>
          <GrammarFeedback attempt={feedback} />
          <Text color={VERDICT_COLOR[feedback.grade.verdict]} dimColor>
            Enter untuk lanjut.
          </Text>
        </>
      ) : (
        <Box marginTop={1} flexDirection="column">
          <Text dimColor>1-9 pilih · u undo · c kosongkan · h petunjuk · s lewati</Text>
          <Text dimColor>{session.complete ? 'Enter kirim · ' : ''}Esc keluar</Text>
        </Box>
      )}
    </Box>
  );
}
