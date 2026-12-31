/** `japanize run stats [report]` (P7.7): data nyata dari SQLite lewat adapter, dengan --now yang dibekukan. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runStatic } from '../src/static';

const NOW = '2026-12-17T12:00:00Z';

async function run(args: string[]) {
  let out = '';
  const code = await runStatic(args, { out: (t) => (out += `${t}\n`), err: (t) => (out += `${t}\n`) });
  return { code, out };
}

test('stats: quiz + build tercatat, review --json sesuai kontrak, export/import membawa percobaan grammar', async () => {
  const home = mkdtempSync(join(tmpdir(), 'japanize-dash-'));
  const exported = join(home, 'export');
  const base = ['--home', home, '--now', NOW, '--seed', '1'];
  const json = async (...args: string[]) => {
    const result = await run([...args, ...base, '--json']);
    assert.equal(result.code, 0, result.out);
    return JSON.parse(result.out).steps[0];
  };
  const value = (view: { headline: { id: string; value: string }[] }, id: string) =>
    view.headline.find((s) => s.id === id)?.value;
  try {
    await json('quiz', '-n', '3', '-m', 'type', '--auto', 'correct');
    await json('build', '--auto', 'correct');

    const overview = (await json('stats', 'overview')).view;
    assert.equal(value(overview, 'accuracy'), '100.0%');
    assert.equal(value(overview, 'currentStreak'), '1 day');

    const review = (await json('stats', 'review')).view;
    assert.equal(review.report, 'review');
    assert.equal(review.forecast.length, 7);
    assert.deepEqual(review.retention, { status: 'unavailable', reason: 'retention-not-tracked' });

    const weekly = (await json('stats', '--period', 'weekly')).view;
    assert.equal(weekly.activity.granularity, 'weekly');
    assert.ok(weekly.totals.answers >= 3, 'field lama /stats tetap ada');

    const text = await run(['stats', 'history', ...base]);
    assert.match(text.out, /total\s+1/);
    assert.equal((await run(['stats', '--period', 'yearly', ...base])).code, 1);

    const out = await json('export', exported);
    assert.match(out.logs.join(' '), /[1-9]\d* percobaan grammar/);
    const fresh = await run(['import-progress', exported, '--fresh', '--json']);
    assert.equal(fresh.code, 0, fresh.out);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
