import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CommandRegistry, CommandUsageError, UnknownCommandError } from '@japanize/shared';

interface Ctx {
  calls: string[];
  quizOn: boolean;
}

const newCtx = (quizOn = false): Ctx => ({ calls: [], quizOn });

function sample(): CommandRegistry<Ctx> {
  const reg = new CommandRegistry<Ctx>();
  reg.register({
    name: 'set',
    summary: 'Set pengaturan',
    group: 'Pengaturan',
    subcommands: [
      {
        name: 'direction',
        aliases: ['arah'],
        summary: 'Arah terjemahan',
        handler: (ctx, args) => {
          ctx.calls.push(`set direction ${args.join(' ')}`);
        },
      },
      {
        name: 'mode',
        summary: 'Mode quiz',
        handler: (ctx, args) => {
          ctx.calls.push(`set mode ${args.join(' ')}`);
        },
        subcommands: [
          {
            name: 'strict',
            summary: 'Mode ketat',
            handler: (ctx, args) => {
              ctx.calls.push(`set mode strict ${args.join(' ')}`);
            },
          },
        ],
      },
    ],
  });
  reg.register({
    name: 'quiz',
    aliases: ['start'],
    summary: 'Mulai quiz',
    group: 'Quiz',
    handler: (ctx, args) => {
      ctx.calls.push(`quiz ${args.join(' ')}`);
    },
  });
  reg.register({
    name: 'hint',
    summary: 'Hint soal aktif',
    group: 'Quiz',
    when: (ctx) => ctx.quizOn,
    handler: (ctx) => {
      ctx.calls.push('hint');
    },
  });
  return reg;
}

test('dispatch turun ke subperintah dan meneruskan sisa token sebagai argumen', async () => {
  const reg = sample();
  const ctx = newCtx();
  await reg.dispatch(ctx, '/set direction ja-meaning extra');
  await reg.dispatch(ctx, '/set mode strict on');
  await reg.dispatch(ctx, '/set mode on');
  assert.deepEqual(ctx.calls, ['set direction ja-meaning extra', 'set mode strict on', 'set mode on']);
});

test('alias berlaku di setiap level', async () => {
  const reg = sample();
  const ctx = newCtx();
  await reg.dispatch(ctx, '/set arah mixed');
  await reg.dispatch(ctx, '/start -n 5');
  assert.deepEqual(ctx.calls, ['set direction mixed', 'quiz -n 5']);
});

test('grup tanpa handler dipanggil tanpa subperintah menghasilkan pesan pemakaian', () => {
  const reg = sample();
  assert.throws(
    () => reg.resolve(['set']),
    (err: unknown) => {
      assert.ok(err instanceof CommandUsageError);
      assert.equal(err.message, 'Pemakaian: /set <direction|mode>');
      return true;
    },
  );
});

test('subperintah tidak dikenal di dalam grup memberi saran yang paling mirip', () => {
  const reg = sample();
  assert.throws(
    () => reg.resolve(['set', 'dirction']),
    (err: unknown) => {
      assert.ok(err instanceof UnknownCommandError);
      assert.equal(err.hint, 'Maksud kamu /set direction?');
      return true;
    },
  );
});

test('akar yang tidak dikenal memberi saran dari level teratas', () => {
  const reg = sample();
  assert.throws(
    () => reg.resolve(['qiuz']),
    (err: unknown) => {
      assert.ok(err instanceof UnknownCommandError);
      assert.equal(err.hint, 'Maksud kamu /quiz?');
      return true;
    },
  );
});

test('get menelusuri jalur bersarang dan mengembalikan undefined bila putus', () => {
  const reg = sample();
  assert.equal(reg.get(['set', 'mode', 'strict'])?.name, 'strict');
  assert.deepEqual(reg.get(['set', 'arah'])?.path, ['set', 'direction']);
  assert.equal(reg.get(['set', 'nope']), undefined);
  assert.equal(reg.get([]), undefined);
});

test('nama yang sama boleh ada di level berbeda, tetapi tidak di level yang sama', () => {
  const reg = new CommandRegistry<Ctx>();
  reg.register({
    name: 'a',
    summary: 'a',
    subcommands: [{ name: 'x', summary: 'x', handler: () => {} }],
  });
  reg.register({ name: 'x', summary: 'x', handler: () => {} });
  assert.throws(
    () =>
      reg.register({ name: 'b', summary: 'b', subcommands: [{ name: 'x', summary: 'x', aliases: ['x'], handler: () => {} }] }),
    /Perintah ganda: x/,
  );
});

test('when pada induk menyembunyikan seluruh subperintahnya dari saran', () => {
  const reg = new CommandRegistry<Ctx>();
  reg.register({
    name: 'quizctl',
    summary: 'kontrol',
    when: (ctx) => ctx.quizOn,
    subcommands: [{ name: 'pause', summary: 'jeda', handler: () => {} }],
  });
  assert.deepEqual(reg.suggest(newCtx(false), 'quizctl '), []);
  assert.deepEqual(
    reg.suggest(newCtx(true), 'quizctl ').map((c) => c.path.join(' ')),
    ['quizctl pause'],
  );
});

test('suggest tanpa spasi mencari di level teratas; dengan spasi mencari di dalam induk', () => {
  const reg = sample();
  const ctx = newCtx();
  assert.deepEqual(
    reg.suggest(ctx, '/se').map((c) => c.name),
    ['set'],
  );
  assert.deepEqual(
    reg.suggest(ctx, 'set ').map((c) => c.path.join(' ')),
    ['set direction', 'set mode'],
  );
  assert.deepEqual(
    reg.suggest(ctx, 'set dir').map((c) => c.path.join(' ')),
    ['set direction'],
  );
  assert.deepEqual(reg.suggest(ctx, 'unknown '), []);
});

test('suggest fuzzy mengurutkan prefiks terdekat di atas dan menerima typo ringan', () => {
  const reg = new CommandRegistry<Ctx>();
  reg.register({ name: 'words', summary: 'Daftar kosakata', handler: () => {} });
  reg.register({ name: 'world', summary: 'World view', handler: () => {} });
  reg.register({ name: 'quiz', summary: 'Mulai quiz', handler: () => {} });

  assert.deepEqual(
    reg.suggest(newCtx(), '/wor').map((command) => command.name),
    ['words', 'world'],
  );
  assert.deepEqual(
    reg.suggest(newCtx(), '/wrd').map((command) => command.name),
    ['words', 'world'],
  );
});

test('hint dari when diuji lewat suggest: perintah kontrol hanya muncul saat quiz aktif', () => {
  const reg = sample();
  assert.equal(
    reg.suggest(newCtx(false), '').some((c) => c.name === 'hint'),
    false,
  );
  assert.equal(
    reg.suggest(newCtx(true), '').some((c) => c.name === 'hint'),
    true,
  );
});

test('all() memberi urutan tampil: grup terurut, induk diikuti anak-anaknya', () => {
  const reg = sample();
  assert.deepEqual(
    reg.all().map((c) => c.path.join(' ')),
    ['hint', 'quiz', 'set', 'set direction', 'set mode', 'set mode strict'],
  );
});

test('perintah bersarang mewarisi grup induk bila tidak menentukan sendiri', () => {
  const reg = sample();
  assert.equal(reg.get(['set', 'mode', 'strict'])?.group, 'Pengaturan');
});
