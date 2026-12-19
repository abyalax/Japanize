import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allExamples, canonSentence, findPattern, loadGrammarFromJson, matchesPattern, validatePattern } from '../src/index.js';
import { GRAMMAR } from './support.js';

test('data grammar.json: semua pola valid (struktur, tokens == ja, signature cocok)', () => {
  const problems = GRAMMAR.flatMap((p) => validatePattern(p));
  assert.deepEqual(problems, []);
});

test('data grammar.json: id pola dan id contoh unik', () => {
  const patternIds = GRAMMAR.map((p) => p.id);
  assert.equal(new Set(patternIds).size, patternIds.length);
  const exampleIds = allExamples(GRAMMAR).map((e) => e.id);
  assert.equal(new Set(exampleIds).size, exampleIds.length);
});

test('canonSentence membuang spasi, tanda baca, dan melipat lebar-penuh', () => {
  assert.equal(canonSentence('あした しけんが ありますから、べんきょうします。'), 'あしたしけんがありますからべんきょうします');
  assert.equal(canonSentence('これは　ほん です？'), 'これはほんです');
  assert.equal(canonSentence('９じから５じまで'), '9じから5じまで');
});

test('matchesPattern: cocok dan tidak cocok', () => {
  const p = findPattern(GRAMMAR, 'n-wa-n-desu');
  assert.ok(p, 'Pattern n-wa-n-desu not found');
  assert.equal(matchesPattern(p, 'わたしはがくせいです'), true);
  assert.equal(matchesPattern(p, 'わたしがくせいはです'), false);
});

test('loadGrammarFromJson: menolak data rusak dengan pesan yang jelas', () => {
  assert.throws(() => loadGrammarFromJson('{'), /tidak bisa dibaca sebagai JSON/);
  assert.throws(() => loadGrammarFromJson('{}'), /harus berupa array pola/);
  const base = { id: 'x', title: 't', formula: 'f', level: 'N5', explanation: 'e', signature: '^.+$' };
  assert.throws(() => loadGrammarFromJson(JSON.stringify([{ ...base, level: 'N9', examples: [] }])), /"level" harus salah satu/);
  assert.throws(
    () => loadGrammarFromJson(JSON.stringify([{ ...base, examples: [{ ja: 'ab', idn: 'ab', tokens: ['a', 'b'], id: 'x#1' }] }])),
    /field "id"\/"patternId" tidak ditulis/,
  );
  assert.throws(
    () =>
      loadGrammarFromJson(
        JSON.stringify([
          { ...base, examples: [] },
          { ...base, examples: [] },
        ]),
      ),
    /id pola ganda: x/,
  );
});

test('loadGrammarFromJson: id contoh dibuat dari posisi, field opsional ikut terbawa', () => {
  const [pattern] = loadGrammarFromJson(
    JSON.stringify([
      {
        ...{ id: 'p', title: 't', formula: 'f', level: 'N5', explanation: 'e', signature: 'あ' },
        examples: [
          { ja: 'あい', idn: 'cinta', tokens: ['あ', 'い'], idAnswers: ['kasih sayang'] },
          { ja: 'あい', idn: 'cinta', tokens: ['あ', 'い'] },
        ],
      },
    ]),
  );
  assert.deepEqual(
    pattern.examples.map((e) => e.id),
    ['p#1', 'p#2'],
  );
  assert.deepEqual(pattern.examples[0].idAnswers, ['kasih sayang']);
  assert.equal(pattern.examples[1].idAnswers, undefined);
});
