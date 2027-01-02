import { Text } from 'ink';
import type React from 'react';
import { useCliText } from '../../shell/useCliText.js';

/** Petunjuk kembali ke dashboard, dipakai di banyak layar. */
export function BackHint(): React.JSX.Element {
  const text = useCliText();
  return <Text dimColor>{text.backHint}</Text>;
}
