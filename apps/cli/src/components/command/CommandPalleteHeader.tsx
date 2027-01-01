import { Box, Text } from 'ink';
import { PALETTE } from '../../shared/lib/theme';

interface CommandPaletteHeaderProps {
  timeStr: string;
  dateStr: string;
  monthName: string;
  dayName: string;
  username: string;
  hostname: string;
  screen: string;
}

export function CommandPaletteHeader({
  timeStr,
  dateStr,
  monthName,
  dayName,
  username,
  hostname,
  screen,
}: CommandPaletteHeaderProps) {
  const navPath = screen === 'dashboard' ? 'japanize' : `japanize \uF061 ${screen}`;

  return (
    <Box flexDirection="column">
      <Text color={PALETTE.orange}>
        <Text color={PALETTE.muted}>╭─ </Text>
        {'\uF017 '}
        {timeStr}
        <Text color={PALETTE.muted}>{' | '}</Text>
        {'\uF073 '}
        {dateStr}
        {' \uF101 '}
        {monthName}
        <Text bold>{' : '}</Text>
        {dayName}
        {' \uF105'}
      </Text>

      <Text color={PALETTE.foreground}>
        <Text color={PALETTE.muted}>{'\u2502  '}</Text>
        {'\uF007 '}
        {username}
        <Text color={PALETTE.muted}>{' | '}</Text>
        {'\uE316 '}
        {hostname}
      </Text>

      <Text color={PALETTE.green}>
        <Text color={PALETTE.muted}>{'\u2502  '}</Text>
        {'\uF015 \uF061 '}
        {navPath}
      </Text>
    </Box>
  );
}
