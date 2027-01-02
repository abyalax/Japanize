import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { hasPayload, listCommands, logRun, makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: alias command', { concurrency: CONCURRENCY }, () => {
  test('setiap alias meresolusi ke command kanonik yang sama', async () => {
    const commands = await listCommands();
    const aliasSteps: Array<{
      alias: string;
      canonical: string;
      argv: string;
    }> = [];

    for (const command of commands) {
      for (const alias of command.aliases) {
        if (command.path.join(' ') === 'exit') continue;

        aliasSteps.push({
          alias,
          canonical: command.path.join(' '),
          argv: [...command.path.slice(0, -1), alias].join(' '),
        });
      }
    }

    assert.ok(aliasSteps.length > 20, `hanya ${aliasSteps.length} alias ditemukan`);

    const env = makeEnv('alias');
    const { json, envelope } = await runScript(
      env,
      aliasSteps.map((item) => `/${item.argv}`),
    );

    logRun('alias', 'json', json, { aliases: aliasSteps.length });

    assert.equal(envelope.steps.length, aliasSteps.length);

    for (const [index, alias] of aliasSteps.entries()) {
      const step = envelope.steps[index];

      assert.notEqual(step.error?.kind, 'unknown-command', `alias /${alias.argv} tidak dikenali`);
      assert.notEqual(step.error?.kind, 'internal', `alias /${alias.argv}: ${step.error?.message}`);
      assert.equal(step.command, alias.canonical, `alias /${alias.argv} harus meresolusi ke /${alias.canonical}`);
      assert.ok(hasPayload(step), `alias /${alias.argv}: KOSONG`);
    }
  });
});
