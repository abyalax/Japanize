#!/usr/bin/env node
/**
 * Minimal proof of concept for cooked-mode input with IME support.
 *
 * This script tests native terminal line input for Japanese IME composition
 * without any Ink rendering. It's used to verify that:
 * 1. Cooked mode can be entered and exited safely
 * 2. IME composition text is displayed
 * 3. Candidate selection windows appear
 * 4. Unicode, kana, kanji, and emoji are preserved
 *
 * Run with: tsx test-cooked-input.ts
 */

import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline';

console.log('=== Cooked Mode IME Test ===\n');

async function testCookedInput() {
  const rl = createInterface({
    input: stdin,
    output: stdout,
    prompt: 'Enter Japanese text (IME should work): ',
    terminal: true,
  });

  console.log('Instructions:');
  console.log('1. Enable Japanese IME (e.g., Microsoft IME)');
  console.log('2. Type Japanese text using IME composition');
  console.log('3. Verify that composition text is displayed as you type');
  console.log('4. Verify that candidate selection windows appear');
  console.log('5. Press Enter to submit\n');

  const line = await new Promise<string>((resolve) => {
    rl.prompt();
    rl.once('line', (input) => {
      resolve(input);
    });
  });

  rl.close();

  console.log('\n--- Result ---');
  console.log(`Received: "${line}"`);
  console.log(`Length: ${line.length} characters`);
  console.log(`Bytes: ${Buffer.byteLength(line, 'utf8')} bytes`);

  // Analyze the input
  const hasHiragana = /[\u3040-\u309F]/.test(line);
  const hasKatakana = /[\u30A0-\u30FF]/.test(line);
  const hasKanji = /[\u4E00-\u9FAF]/.test(line);
  const hasEmoji =
    /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F700}-\u{1F77F}]|[\u{1F780}-\u{1F7FF}]|[\u{1F800}-\u{1F8FF}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA00}-\u{1FA6F}]|[\u{1FA70}-\u{1FAFF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(
      line,
    );

  console.log('\n--- Analysis ---');
  console.log(`Hiragana: ${hasHiragana ? '✓' : '✗'}`);
  console.log(`Katakana: ${hasKatakana ? '✓' : '✗'}`);
  console.log(`Kanji: ${hasKanji ? '✓' : '✗'}`);
  console.log(`Emoji: ${hasEmoji ? '✓' : '✗'}`);

  console.log('\nTest completed successfully!');
}

testCookedInput().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
