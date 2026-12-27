import { Box, Text } from 'ink';
import type React from 'react';
import { Fragment } from 'react';

export interface ViewTableProps<T> {
  title: string;
  summary: string;
  header: string;
  separator: string;
  rows: T[];
  rowKey: (row: T) => string;
  renderRow: (row: T) => React.ReactNode;
  footer: string;
}

/** Shared terminal table frame for read only views. */
export function ViewTable<T>({
  title,
  summary,
  header,
  separator,
  rows,
  rowKey,
  renderRow,
  footer,
}: ViewTableProps<T>): React.JSX.Element {
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color="cyan">
        {title}
      </Text>
      <Text dimColor>{summary}</Text>
      <Box flexDirection="column" marginTop={1}>
        <Text dimColor>{header}</Text>
        <Text dimColor>{separator}</Text>
      </Box>
      {rows.map((row) => (
        <Fragment key={rowKey(row)}>{renderRow(row)}</Fragment>
      ))}
      <Box marginTop={1}>
        <Text dimColor>{footer}</Text>
      </Box>
    </Box>
  );
}
