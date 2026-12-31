import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BuilderPiece } from '@japanize/grammar';
import { builderSuggestion, resolveBuilderInput } from '../src/features/grammar/lib/builderInput.js';

const pieces: BuilderPiece[] = [
  { id: 0, text: 'わたし' },
  { id: 1, text: 'は' },
  { id: 2, text: 'がくせい' },
  { id: 3, text: 'です' },
];

test('builder autocomplete completes a romaji prefix to a kana piece', () => {
  assert.equal(builderSuggestion('wata', pieces), 'わたし');
  assert.equal(builderSuggestion('わた', pieces), 'わたし');
});

test('builder input resolves a full romaji sentence to piece ids', () => {
  assert.deepEqual(resolveBuilderInput('watashiha gakusei desu', pieces), [0, 1, 2, 3]);
});

test('builder input resolves kana and rejects missing or duplicate pieces', () => {
  assert.deepEqual(resolveBuilderInput('わたしはがくせいです', pieces), [0, 1, 2, 3]);
  assert.equal(resolveBuilderInput('わたしは', pieces), null);
});
