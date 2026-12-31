import { Box, Text } from 'ink';
import type React from 'react';
import { useEffect, useId } from 'react';
import { useTextInput } from '../../../hooks/useTextInput.js';
import { clearCursorAnchor, displayWidth, measureOrigin, parkCursor, setCursorAnchor } from '../../../shared/lib/cursorAnchor.js';

export interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  focus?: boolean;
}

export function TextInput({ value, onChange, onSubmit, focus = true }: TextInputProps): React.JSX.Element {
  const { chars, cursor, selection, inputRef } = useTextInput({ value, onChange, onSubmit, focus });
  const content: React.JSX.Element[] = [];
  const id = useId();

  // Kursor asli terminal (berkedip, sekaligus tempat preview IME) ikut kursor input ini.
  // Didaftarkan saat render; posisinya baru dihitung ketika frame ditulis.
  if (focus) {
    setCursorAnchor(id, () => {
      const origin = measureOrigin(inputRef.current);
      return origin && { row: origin.row, col: origin.col + displayWidth(chars.slice(0, cursor).join('')) };
    });
  }
  useEffect(() => {
    if (focus) parkCursor();
    else clearCursorAnchor(id);
  });
  useEffect(() => () => clearCursorAnchor(id), [id]);

  for (let index = 0; index <= chars.length; index++) {
    if (index === cursor) {
      content.push(
        <Text key={`cursor-${index}`} inverse>
          {chars[index] ?? ' '}
        </Text>,
      );
      if (index < chars.length) continue;
    }

    if (index < chars.length) {
      const selected = selection !== null && index >= selection[0] && index < selection[1];
      content.push(
        <Text key={`char-${index}`} inverse={selected}>
          {chars[index]}
        </Text>,
      );
    }
  }

  return (
    <Box ref={inputRef}>
      <Text>{content}</Text>
    </Box>
  );
}
