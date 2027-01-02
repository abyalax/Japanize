import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject } from '../cases/index.js';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: SRS now', { concurrency: CONCURRENCY }, () => {
  test('--now menggeser tanggal jatuh tempo dan mengunci tanggal stats', async () => {
    const env = makeEnv('srs-now');
    const { envelope } = await runScript(env, [
      '/quiz 1 -n 4 --auto correct',
      '/due',
      '/due --auto correct --now +30d',
      '/stats',
    ]);
    const [, dueToday, dueLater, stats] = envelope.steps;
    assert.equal(dueToday.ok, false, 'tepat setelah dijawab benar, tidak ada yang jatuh tempo');
    assert.equal(dueLater.ok, true, JSON.stringify(dueLater.error));
    assert.ok(questionsOf(dueLater).length > 0);
    const days = (stats.view?.week as JsonObject).days as JsonObject[];
    assert.equal(days.at(-1)?.date, '2026-01-31', 'jam sticky: hari terakhir mingguan = FIXED_NOW + 30d');
  });
});
