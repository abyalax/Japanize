import { Box, Text } from 'ink';
import { PALETTE } from '../../shared/lib/theme';
import { TextInput } from '../ui/input';

interface CommandPaletteInputProps {
  value: string;
  focused: boolean;
  showHint: boolean;
  onChange: (value: string) => void;
  onSubmit: (line: string) => void;
}

export function CommandPaletteInput({ value, focused, showHint, onChange, onSubmit }: CommandPaletteInputProps) {
  return (
    <Box>
      <Text color={PALETTE.muted}>╰─❯ </Text>

      <TextInput focus={focused} value={value} onChange={onChange} onSubmit={onSubmit} />

      <Text dimColor>{focused && showHint && ' (Esc untuk batal, Tab untuk autocomplete)'}</Text>
    </Box>
  );
}
