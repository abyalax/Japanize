import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { listCommands, makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: command help', { concurrency: CONCURRENCY }, () => {
  test('/help menampilkan detail setiap command', async () => {
    const commands = await listCommands();
    const env = makeEnv('help-each');

    const paths = commands.filter((command) => command.path[0] !== 'dashboard').map((command) => command.path.join(' '));

    const { envelope } = await runScript(
      env,
      paths.map((path) => `/help ${path}`),
    );

    for (const [index, path] of paths.entries()) {
      const logs = envelope.steps[index].logs.join('\n');

      assert.ok(logs.length > 0, `/help ${path}: KOSONG`);
      assert.doesNotMatch(logs, /tidak dikenal/, `/help ${path}`);
      assert.ok(logs.includes('Grup:'), `/help ${path}: tidak memuat grup`);
    }
  });
});
