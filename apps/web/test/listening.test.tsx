// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readListeningFiles } from '@/data/listeningFiles';
import { openRepositories } from '@/data/repositories';
import { seedFiles } from './seedFiles';

describe('listening', () => {
  it('membaca pelajaran dari file pilihan dan menyimpan progres serta indeksnya', async () => {
    const { tracks } = await readListeningFiles([
      new File([''], 'minna_shokyu_1_001.mp3'),
      new File(['第3課 会話'], 'minna_shokyu_1_001.kanji.txt'),
    ]);
    expect(tracks[0]).toMatchObject({ lesson: 3, section: 'conversation', transcript: '第3課 会話' });

    const { listening } = await openRepositories(seedFiles(), 'listening-test');
    await listening.saveIndex(tracks);
    await listening.record(tracks[0].id);
    await listening.record(tracks[0].id);
    expect(await listening.index()).toEqual([{ id: 'minna_shokyu_1_001', lesson: 3 }]);
    expect((await listening.progress())[tracks[0].id].plays).toBe(2);
  });
});
