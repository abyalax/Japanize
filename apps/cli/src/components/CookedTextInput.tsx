/**
 * CookedTextInput - Hybrid input component for IME support
 *
 * This component switches to cooked mode when focused, allowing Japanese IME
 * composition to work properly. It restores Ink's raw mode after submission.
 *
 * With cursor handoff enabled, it positions the terminal cursor at the input field
 * location before entering cooked mode, keeping the input visually integrated.
 *
 * Usage:
 * ```tsx
 * <CookedTextInput
 *   placeholder="Type Japanese text..."
 *   onSubmit={(value) => console.log(value)}
 *   onCancel={() => console.log('cancelled')}
 *   useCursorHandoff={true}
 * />
 * ```
 */

import { Box, Text, useStdout } from 'ink';
import type React from 'react';
import { useEffect, useState } from 'react';
import { inputModeManager } from '../lib/inputModeManager.js';

export interface CookedTextInputProps {
  /** Placeholder text shown when input is empty */
  placeholder?: string;
  /** Initial value */
  initialValue?: string;
  /** Callback when user submits (Enter) */
  onSubmit: (value: string) => void;
  /** Callback when user cancels (Esc/SIGINT) */
  onCancel?: () => void;
  /** Whether to mask the input (for passwords) */
  mask?: boolean;
  /** Label to show before the input */
  label?: string;
  /** Whether the input is currently active */
  active?: boolean;
  /** Use cursor handoff to keep input visually integrated (default: false) */
  useCursorHandoff?: boolean;
  /** Known header height for cursor positioning calculation */
  headerHeight?: number;
  /** Known footer height for cursor positioning calculation */
  footerHeight?: number;
  /** Manual override for cursor row (1-based from top). If specified, overrides calculation. */
  cursorRow?: number;
  /** Manual override for cursor column (1-based from left). If specified, overrides calculation. */
  cursorCol?: number;
}

export function CookedTextInput({
  placeholder = '',
  initialValue = '',
  onSubmit,
  onCancel,
  mask = false,
  label = '',
  active = true,
  useCursorHandoff = false,
  headerHeight = 6,
  footerHeight = 1,
  cursorRow,
  cursorCol,
}: CookedTextInputProps): React.JSX.Element {
  const [isCookedMode, setIsCookedMode] = useState(false);
  const [currentValue, setCurrentValue] = useState(initialValue);
  const [cursorPosition, setCursorPosition] = useState<{ row: number; col: number } | null>(null);
  const { stdout } = useStdout();

  // Separate effect for cursor position calculation (always runs when rendered)
  useEffect(() => {
    if (!useCursorHandoff) return;

    // Use manual override if provided, otherwise calculate
    if (cursorRow !== undefined && cursorCol !== undefined) {
      setCursorPosition({ row: cursorRow, col: cursorCol });
      return;
    }

    // Calculate cursor position based on terminal dimensions
    // This is a heuristic - actual position depends on content
    const rows = stdout.rows || 24;
    const cols = stdout.columns || 80;

    // For GrammarTranslate screen, the input appears after:
    // - Header (6 lines)
    // - Title line (1 line)
    // - Prompt line (1 line)
    // - Margin top (1 line)
    // So approximately row 10-11 from top
    const estimatedRow = headerHeight + 4; // More conservative estimate
    const estimatedCol = 2; // After paddingX={1}

    setCursorPosition({ row: estimatedRow, col: estimatedCol });
  }, [useCursorHandoff, stdout.rows, stdout.columns, headerHeight, cursorRow, cursorCol]);

  // Handle terminal resize - recalculate cursor position
  useEffect(() => {
    if (!useCursorHandoff) return;

    // Don't recalculate if manual override is set
    if (cursorRow !== undefined && cursorCol !== undefined) {
      return;
    }

    const handleResize = () => {
      const rows = stdout.rows || 24;
      const cols = stdout.columns || 80;
      const contentHeight = rows - headerHeight - footerHeight;
      const estimatedRow = headerHeight + contentHeight - 3;
      const estimatedCol = 2;

      setCursorPosition({ row: estimatedRow, col: estimatedCol });
    };

    stdout.on('resize', handleResize);
    return () => {
      stdout.off('resize', handleResize);
    };
  }, [useCursorHandoff, stdout, headerHeight, footerHeight, cursorRow, cursorCol]);

  // When active changes, activate cooked mode using cached cursor position
  useEffect(() => {
    if (!active) return;

    let restoreFn: (() => Promise<void>) | null = null;
    let isMounted = true;

    const activateCookedMode = async () => {
      try {
        setIsCookedMode(true);

        // Enter cooked mode with cursor handoff if enabled
        restoreFn = await inputModeManager.enterCookedMode({
          prompt: label ? `${label} ` : '',
          cursorPosition: cursorPosition ?? undefined,
          useCursorHandoff: useCursorHandoff && cursorPosition !== null,
        });

        const rl = inputModeManager.getActiveReadline();
        if (!rl) {
          throw new Error('Failed to create readline session');
        }

        // Set initial value if provided
        if (initialValue) {
          rl.write(initialValue);
        }

        // Handle line submission
        const handleLine = (line: string) => {
          if (!isMounted) return;
          setCurrentValue(line);
          onSubmit(line);
          setIsCookedMode(false);
        };

        // Handle cancellation
        const handleSigint = () => {
          if (!isMounted) return;
          if (onCancel) onCancel();
          setIsCookedMode(false);
        };

        rl.on('line', handleLine);
        rl.on('SIGINT', handleSigint);

        // Clean up handlers
        return () => {
          rl.off('line', handleLine);
          rl.off('SIGINT', handleSigint);
        };
      } catch (error) {
        console.error('Error activating cooked mode:', error);
        setIsCookedMode(false);
      }
    };

    const cleanup = async () => {
      if (restoreFn) {
        await restoreFn();
        restoreFn = null;
      }
    };

    // Activate cooked mode when component becomes active
    activateCookedMode();

    // Cleanup on unmount
    return () => {
      isMounted = false;
      cleanup();
    };
  }, [active, initialValue, label, onSubmit, onCancel, cursorPosition, useCursorHandoff]);

  // When in cooked mode, we don't render anything because the terminal
  // is handling the input directly. We only render a placeholder when not active.
  if (!active) {
    return (
      <Box marginTop={1}>
        <Text dimColor>{placeholder || 'Press Enter to activate input'}</Text>
      </Box>
    );
  }

  // When in cooked mode, the terminal handles rendering directly
  // We render a minimal indicator to show the component is active
  if (isCookedMode) {
    return (
      <Box marginTop={1}>
        <Text dimColor color="green">
          [IME Active - Use terminal input]
        </Text>
      </Box>
    );
  }

  // Render the input element
  return (
    <Box marginTop={1}>
      <Text color="blue">{label ? `${label} ` : ''}</Text>
      <Text dimColor>{placeholder}</Text>
    </Box>
  );
}
