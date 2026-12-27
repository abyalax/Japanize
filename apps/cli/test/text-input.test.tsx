import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MouseProvider } from '@ink-tools/ink-mouse';
import { render } from 'ink';
import { useState } from 'react';
import { TextInput } from '../src/components/ui/input/TextInput.js';
import { createMouseFilteredStdin } from '../src/shared/lib/mouse.js';
import { FakeStdin, FakeStdout } from './support/ink-harness.js';

async function boot(initialValue = '') {
  const stdin = new FakeStdin();
  const stdout = new FakeStdout(80, 20, true);
  let value = initialValue;
  let submitted = '';

  function InputHarness() {
    const [current, setCurrent] = useState(initialValue);
    return (
      <TextInput
        value={current}
        onChange={(next) => {
          value = next;
          setCurrent(next);
        }}
        onSubmit={(next) => (submitted = next)}
      />
    );
  }

  const instance = render(
    <MouseProvider>
      <InputHarness />
    </MouseProvider>,
    {
      stdin: createMouseFilteredStdin(stdin as unknown as NodeJS.ReadStream),
      stdout: stdout as unknown as NodeJS.WriteStream,
      debug: false,
      exitOnCtrlC: false,
      patchConsole: false,
    },
  );
  const press = async (input: string) => {
    stdin.write(input);
    await instance.waitUntilRenderFlush();
  };
  const submit = async () => {
    await press('\r');
    return submitted;
  };
  await instance.waitUntilRenderFlush();
  return {
    press,
    submit,
    get value() {
      return value;
    },
    stdout,
    cleanup: () => instance.unmount(),
  };
}

test('text input: Backspace removes left character and Delete removes right character', async () => {
  const input = await boot('abcd');
  try {
    await input.press('\u001b[D'); // Left, before d
    await input.press('\u001b[3~'); // Delete
    assert.equal(input.value, 'abc');
    await input.press('\x7f'); // Backspace
    assert.equal(input.value, 'ab');
  } finally {
    input.cleanup();
  }
});

test('text input: Ctrl+Backspace removes the preceding word', async () => {
  const input = await boot('one two');
  try {
    await input.press('\x17'); // Ctrl+W, the common terminal encoding for Ctrl+Backspace
    assert.equal(input.value, 'one ');
  } finally {
    input.cleanup();
  }
});

test('text input: inserts multi-character paste at the cursor', async () => {
  const input = await boot('ac');
  try {
    await input.press('\u001b[D');
    await input.press('b 日本語');
    assert.equal(await input.submit(), 'ab 日本語c');
  } finally {
    input.cleanup();
  }
});

test('text input: Shift+Left selects and cut removes the selected text', async () => {
  const input = await boot('hello');
  try {
    await input.press('\u001b[1;2D');
    await input.press('\u001b[1;2D');
    await input.press('\u001b[1;2D');
    await input.press('\x18'); // Ctrl+X
    assert.equal(await input.submit(), 'he');
    assert.ok(input.stdout.frames.some((frame) => frame.includes('\u001b]52;c;')));
  } finally {
    input.cleanup();
  }
});

test('text input: Ctrl+A and Ctrl+C copy all text without changing it', async () => {
  const input = await boot('hello');
  try {
    await input.press('\x01'); // Ctrl+A
    await input.press('\x03'); // Ctrl+C
    assert.equal(input.value, 'hello');
    assert.ok(input.stdout.frames.some((frame) => frame.includes('aGVsbG8=')));
  } finally {
    input.cleanup();
  }
});

test('text input: mouse drag selection includes the first character', async () => {
  const input = await boot('hello');
  try {
    await input.press('\u001b[<0;1;1M'); // press at h
    await input.press('\u001b[<32;5;1M'); // drag through l
    await input.press('\u001b[<0;5;1m'); // release
    await input.press('\x18'); // Ctrl+X
    assert.equal(await input.submit(), 'lo');
  } finally {
    input.cleanup();
  }
});
