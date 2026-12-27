import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MouseProvider } from '@ink-tools/ink-mouse';
import { Box, render, Text } from 'ink';
import { AnchoredPrompt } from '../src/components/ui/AnchoredPrompt.js';
import { currentCursorAnchor } from '../src/shared/lib/cursorAnchor.js';
import { FakeStdin, FakeStdout } from './support/ink-harness.js';

const noop = () => {};

async function anchorBelow(lines: number, viewportHeight?: number) {
  const tree = (
    <MouseProvider>
      <Box flexDirection="column" height={viewportHeight} overflow="hidden">
        <Box flexDirection="column" flexShrink={0}>
          {Array.from({ length: lines }, (_, i) => `line ${i}`).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
          <AnchoredPrompt prefix="> " value="にほ" onChange={noop} onSubmit={noop} />
        </Box>
      </Box>
    </MouseProvider>
  );
  const instance = render(tree, {
    stdin: new FakeStdin() as unknown as NodeJS.ReadStream,
    stdout: new FakeStdout() as unknown as NodeJS.WriteStream,
    debug: true,
    patchConsole: false,
  });
  await instance.waitUntilRenderFlush();
  const anchor = currentCursorAnchor();
  instance.unmount();
  return anchor;
}

test('the IME anchor follows the measured position of the prompt', async () => {
  const three = await anchorBelow(3);
  const eight = await anchorBelow(8);
  assert.ok(three && eight);
  assert.equal(eight.row - three.row, 5);
  assert.equal(three.col, 1 + 2 + 4);
});

test('a prompt clipped by the viewport has no anchor', async () => {
  assert.equal(await anchorBelow(8, 4), null);
});
