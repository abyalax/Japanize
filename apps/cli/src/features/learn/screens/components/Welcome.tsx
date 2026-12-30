/** Layar sambutan dan pilih level JLPT (welcome, startChoice). */
import type { JlptLevel, WelcomeView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import type { MenuItem } from '../../controllers/menu.js';
import { Keys, Menu, Title } from './Shared.js';

export function Welcome({ view, cursor, items }: { view: WelcomeView; cursor: number; items: MenuItem[] }): React.JSX.Element {
  const { data } = view;
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right="Selamat datang" />
      <Box marginTop={1} flexDirection="column">
        <Text>Belajar bahasa Jepang lewat quiz, langkah demi langkah.</Text>
        <Box marginTop={1} flexDirection="column">
          <Text>Kamu akan melewati 3 jalur, selalu berurutan:</Text>
          <Text>
            {'  '}0 <Text bold>Kana</Text> <Text dimColor>hafalkan hiragana & katakana dulu (k lihat tabel, u uji hafalan)</Text>
          </Text>
          <Text>
            {'  '}1 <Text bold>Lesson</Text> <Text dimColor>kosakata per pelajaran (ketik / pilihan / flash)</Text>
          </Text>
          <Text>
            {'  '}2 <Text bold>Grammar</Text> <Text dimColor>pola tata bahasa (susun & terjemahkan)</Text>
          </Text>
          <Text>
            {'  '}3 <Text bold>Sentences</Text> <Text dimColor>latihan kalimat dari pola (ketik kalimat)</Text>
          </Text>
        </Box>
        <Box marginTop={1} flexDirection="column">
          <Text>
            <Text dimColor>Data terdeteksi </Text>
            {data.tracks.map((t) => `${t.units} ${t.label.toLowerCase()}`).join(' · ')}
          </Text>
          <Text dimColor>level siap: {data.readyLevels.length > 0 ? data.readyLevels.join(', ') : '-'}</Text>
        </Box>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text>Mulai dari level JLPT mana?</Text>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter lanjut    Esc lewati" />
      </Box>
    </Box>
  );
}

export function StartChoice({
  fallback,
  readyLevels,
  cursor,
  items,
}: {
  fallback?: { requested: JlptLevel; offered: JlptLevel };
  readyLevels: readonly JlptLevel[];
  cursor: number;
  items: MenuItem[];
}): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title="japanize 言葉" right="Pilih level" />
      <Box marginTop={1} flexDirection="column">
        {fallback ? (
          <>
            <Text color={PALETTE.warn}>⚠ Konten JLPT {fallback.requested} belum tersedia.</Text>
            <Text dimColor>Level yang siap saat ini: {readyLevels.join(', ') || '-'}.</Text>
          </>
        ) : (
          <Text>Mulai dari level JLPT mana?</Text>
        )}
      </Box>
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter lanjut    Esc kembali" />
      </Box>
    </Box>
  );
}
