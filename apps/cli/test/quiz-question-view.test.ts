import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BIG_PROMPT_MAX_LENGTH, isBigPrompt } from '../src/components/quiz/QuestionView.js';

test('short ASCII prompts use big text', () => {
  assert.equal(isBigPrompt('kya'), true);
  assert.equal(isBigPrompt('hari'), true);
  assert.equal(isBigPrompt('a'.repeat(BIG_PROMPT_MAX_LENGTH)), true);
});

test('kana, long, or empty prompts keep the framed text', () => {
  assert.equal(isBigPrompt('きゃ'), false);
  assert.equal(isBigPrompt('a'.repeat(BIG_PROMPT_MAX_LENGTH + 1)), false);
  assert.equal(isBigPrompt(''), false);
});
