/** Daftar kata (P1.1 Vocabulary database): ringkasan pelajaran, atau isi satu pelajaran dengan paging. */

import { type DB, getCardRecords, getLessonSummaries } from '@japanize/database';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { padTerminal, terminalWidth } from '../lib/terminalText.js';
import { PALETTE } from '../lib/theme.js';

export const WORDS_PAGE_SIZE = 15;

export interface WordsProps {
  db: DB;
  /** null = ringkasan semua pelajaran */
  lesson: number | null;
  /** naik tiap isi tabel cards berubah, supaya daftar dimuat ulang */
  version: number;
  /** false saat command PALETTE. terbuka (tombol paging tidak boleh bocor ke input) */
  active: boolean;
}

/**
 * Vocabulary list with semantic colors per design system:
 * - Japanese vocabulary: lavender (magenta)
 * - Indonesian translations: cyan
 * - Metadata: secondary (gray)
 */
export function Words({ db, lesson, version: _version, active }: WordsProps): React.JSX.Element {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), []);

  const summaries = useMemo(() => getLessonSummaries(db), [db]);
  const records = useMemo(() => (lesson === null ? [] : getCardRecords(db, [lesson])), [db, lesson]);
  const pages = Math.max(Math.ceil(records.length / WORDS_PAGE_SIZE), 1);
  const current = Math.min(page, pages - 1);

  useInput(
    (input, key) => {
      if (key.rightArrow || input === 'n') setPage((p) => Math.min(p + 1, pages - 1));
      else if (key.leftArrow || input === 'p') setPage((p) => Math.max(p - 1, 0));
    },
    { isActive: active && lesson !== null },
  );

  if (lesson === null) {
    const total = summaries.reduce((n, s) => n + s.cardCount, 0);
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text bold color={PALETTE.accent}>
          Daftar kata
        </Text>
        <Text dimColor>
          ({summaries.length} pelajaran, {total} kata)
        </Text>
        {summaries.length === 0 && <Text dimColor>Belum ada kata. Set JAPANIZE_DATA atau tambah dengan /add.</Text>}
        {summaries.map((s) => (
          <Text key={s.number}>
            {'  '}
            <Text color={PALETTE.muted}>P{String(s.number).padStart(2)}</Text>
            <Text dimColor>{'  '}</Text>
            <Text>{s.cardCount} kata</Text>
            {s.userCount > 0 && <Text color={PALETTE.warn}>{`  (+${s.userCount} buatan sendiri)`}</Text>}
          </Text>
        ))}
        <Box marginTop={1}>
          <Text dimColor>/words N melihat isi pelajaran · /add N jepang | indonesia menambah kata · Esc kembali.</Text>
        </Box>
      </Box>
    );
  }

  if (records.length === 0) {
    return (
      <Box paddingX={1}>
        <Text color={PALETTE.warn}>Pelajaran {lesson} tidak ada atau kosong. Ketik /words untuk daftar pelajaran.</Text>
      </Box>
    );
  }

  const slice = records.slice(current * WORDS_PAGE_SIZE, (current + 1) * WORDS_PAGE_SIZE);
  const japaneseWidth = Math.max(6, ...slice.map(({ card }) => terminalWidth(card.ja)));
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Daftar kata - Pelajaran {lesson}
      </Text>
      <Text dimColor>
        ({records.length} kata, halaman {current + 1}/{pages})
      </Text>
      <Box marginTop={1}>
        <Text dimColor>{'  P    #   Jepang                                    Indonesia'}</Text>
        <Text dimColor>{` ${'\u2500'.repeat(80)}`}</Text>
      </Box>
      {slice.map(({ card, source }) => (
        <Text key={`${card.lesson}-${card.index}-${card.ja}`}>
          {'  '}
          <Text color={PALETTE.muted}>{card.lesson}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={PALETTE.muted}>{String(card.index).padStart(3)}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={PALETTE.japanese}>{padTerminal(card.ja, japaneseWidth)}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={PALETTE.indonesian}>{card.idn}</Text>
          {source === 'user' && <Text color={PALETTE.warn}>{'  *'}</Text>}
        </Text>
      ))}
      <Box marginTop={1}>
        <Text dimColor>
          {pages > 1 ? '←/→ atau p/n pindah halaman · ' : ''}* = buatan sendiri (bisa /edit, /rm) · Esc kembali.
        </Text>
      </Box>
    </Box>
  );
}
