// @vitest-environment jsdom
// Smoke test bahasa Inggris. Seluruh suite lain berjalan dalam `id` (lihat setup.ts);
// file ini memilih `en` lewat pengaturan tersimpan, sama seperti pengguna sungguhan.

import { DEFAULT_SETTINGS } from '@japanize/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { openRepositories } from '@/data/repositories';
import { cleanup, screen } from './appTestKit';
import { setup } from './practiceKit';
import { seedFiles } from './seedFiles';

afterEach(cleanup);

describe('smoke: bahasa Inggris', () => {
  it('pengaturan en membuat shell, judul layar, dan tombol memakai teks Inggris', async () => {
    await setup('/words?lesson=1', async (name) => {
      const repos = await openRepositories(seedFiles(), name);
      await repos.settings.save({ ...DEFAULT_SETTINGS, locale: 'en' });
    });

    expect(await screen.findByRole('heading', { name: 'Words' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Add word' })).toBeTruthy();
    expect(screen.getAllByRole('navigation', { name: 'Menu' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Tambah kata' })).toBeNull();
  });
});
