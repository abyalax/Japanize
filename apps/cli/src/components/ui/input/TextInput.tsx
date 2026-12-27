import { Box, Text } from 'ink';
import type React from 'react';
import { useTextInput } from '../../../hooks/useTextInput.js';

export interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  focus?: boolean;
}

export function TextInput({ value, onChange, onSubmit, focus = true }: TextInputProps): React.JSX.Element {
  const { chars, cursor, selection, inputRef } = useTextInput({ value, onChange, onSubmit, focus });
  const content: React.JSX.Element[] = [];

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
