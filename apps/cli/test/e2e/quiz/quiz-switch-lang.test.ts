import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

for (const direction of ['id-ja', 'ja-id'] as const) {
  describe(`e2e statis: translate auto cycle ${direction}`, {
    concurrency: CONCURRENCY,
  }, () => {
    test('menghasilkan verdict bervariasi dan tersimpan di /gstats', async () => {
      const env = makeEnv(`translate-${direction}`);
      const { envelope } = await runScript(env, [`/translate ${direction} 4 --auto cycle`, '/gstats']);
      const step = envelope.steps[0];

      assert.equal(step.ok, true, JSON.stringify(step.error));

      const items = step.session?.items as Array<{
        grade?: { verdict?: string };
      }>;

      assert.equal(items.length, 4);
      assert.ok(
        new Set(items.map((item) => item.grade?.verdict)).size > 1,
        `--auto cycle harus bervariasi: ${items.map((item) => item.grade?.verdict)}`,
      );
      assert.ok((envelope.steps[1].view?.patterns as unknown[]).length > 0);
    });
  });
}
