# Cursor Handoff for Cooked-Mode Input

## Overview

The cursor handoff mechanism solves the visual positioning issue where native cooked-mode input appears at the bottom of the terminal instead of at the Ink input field location.

## Problem

When Japanize switches to cooked mode for Japanese IME input:
- Ink sets stdin to raw mode for TUI interactions
- Cooked mode switches to native terminal line input
- The terminal's readline places the input cursor at the bottom of the screen
- This breaks visual integration with the Ink UI

## Solution

The cursor handoff mechanism:
1. Calculates the estimated position of the Ink input field
2. Positions the terminal cursor at that location before entering cooked mode
3. Clears the line to avoid visual artifacts
4. Allows native input to happen at the correct visual location
5. Clears the input line and restores cursor position after submission

## Implementation

### 1. Cursor Position Calculation

In `CookedTextInput.tsx`:
```typescript
// Calculate cursor position based on terminal dimensions
const rows = stdout.rows || 24;
const cols = stdout.columns || 80;
const contentHeight = rows - headerHeight - footerHeight;
const estimatedRow = headerHeight + contentHeight - 3;
const estimatedCol = 2; // After paddingX={1}
```

This estimates the input field position based on:
- Terminal dimensions
- Known header height (6 lines for Japanize's header)
- Known footer height (1 line for status bar)
- Estimated offset from content area bottom

### 2. Cursor Positioning

In `inputModeManager.ts`:
```typescript
private positionCursor(row: number, col: number): void {
  // ANSI escape sequence: ESC[row;colH
  stdoutStream.write(`\x1b[${row};${col}H`);
}
```

Uses ANSI escape sequences to position the cursor at the specified row and column.

### 3. Line Clearing

In `inputModeManager.ts`:
```typescript
private clearLine(): void {
  // ANSI escape sequence: ESC[K (clear from cursor to end of line)
  stdoutStream.write('\x1b[K');
}
```

Clears the line from the cursor position to the end to avoid visual artifacts.

### 4. Mode Transition Flow

```
User activates input field
         ↓
CookedTextInput calculates cursor position
         ↓
CookedTextInput activates cooked mode
         ↓
InputModeManager.enterCookedMode()
         ↓
Save cursor position
         ↓
Position cursor at input field location
         ↓
Clear line at cursor position
         ↓
Disable Ink raw mode
         ↓
Create readline interface
         ↓
User types (IME composition works at correct location)
         ↓
Enter / Cancel
         ↓
restoreRawMode()
         ↓
Close readline interface
         ↓
Position cursor at saved location
         ↓
Clear line (remove input artifacts)
         ↓
Restore Ink raw mode
         ↓
Ink rerenders (clean state)
```

## Usage

To enable cursor handoff in a component:

```tsx
<CookedTextInput
  placeholder="Type translation..."
  onSubmit={(text) => handleSubmit(text)}
  onCancel={() => handleCancel()}
  active={showInput}
  useCursorHandoff={true}
  headerHeight={6}
  footerHeight={1}
  cursorRow={10}
  cursorCol={2}
/>
```

### Props

- `useCursorHandoff`: Enable cursor positioning (default: false)
- `headerHeight`: Known header height in lines (default: 6)
- `footerHeight`: Known footer height in lines (default: 1)
- `cursorRow`: Manual override for cursor row (1-based from top). If specified, overrides automatic calculation.
- `cursorCol`: Manual override for cursor column (1-based from left). If specified, overrides automatic calculation.

### Positioning

The cursor position can be set in two ways:

1. **Automatic calculation**: Based on terminal dimensions and header/footer heights
   - Formula: `row = headerHeight + (terminalRows - headerHeight - footerHeight) - 3`
   - This is a heuristic and may not be perfectly accurate

2. **Manual override**: Specify exact row and column
   - More precise positioning
   - Recommended for production use after testing

For GrammarTranslate screen, the input appears after:
- Header (6 lines)
- Title line (1 line)
- Prompt line (1 line)
- Margin top (1 line)
- So approximately row 10-11 from top

A good starting point is `cursorRow={10}` and `cursorCol={2}` (after paddingX={1}).

## Limitations

### Heuristic Positioning

The cursor position is an estimate based on terminal dimensions and known layout structure. It may not be perfectly accurate due to:
- Content wrapping (long text that wraps to multiple lines)
- Dynamic content height changes
- Terminal font size variations

For most cases, the heuristic works well. The input will appear near the correct location even if not perfectly aligned.

### Terminal Compatibility

ANSI escape sequences work on most modern terminals:
- Windows Terminal ✅
- VS Code integrated terminal ✅
- PowerShell ✅
- Command Prompt ✅
- Linux terminals ✅
- macOS Terminal ✅

### Resize Handling

The implementation handles terminal resize by recalculating cursor position when the terminal dimensions change.

## Edge Cases Handled

1. **Terminal resize**: Cursor position recalculated on resize events
2. **Cancellation**: Line cleared and cursor restored on Ctrl+C
3. **Long input**: Readline handles horizontal scrolling naturally
4. **Empty input**: Line cleared correctly
5. **Multiple activations**: Only one cooked mode session active at a time

## Cursor Ownership Transfer

### Before Cooked Mode
- **Owner**: Ink (via React render)
- **Cursor**: Managed by Ink's rendering
- **Output**: Ink writes to stdout for TUI rendering

### During Cooked Mode
- **Owner**: Readline (native terminal input)
- **Cursor**: Positioned at input field location via ANSI sequences
- **Output**: Readline handles input display (IME composition visible)
- **Ink**: Rendering paused (component shows minimal indicator)

### After Cooked Mode
- **Owner**: Ink (via React render)
- **Cursor**: Restored to saved position
- **Output**: Ink rerenders cleanly (input line cleared)

## Files Modified

- `apps/cli/src/lib/inputModeManager.ts` - Added cursor positioning and line clearing
- `apps/cli/src/components/CookedTextInput.tsx` - Added cursor position calculation and handoff
- `apps/cli/src/screens/GrammarTranslate.tsx` - Enabled cursor handoff for translate screen

## Testing

To test the cursor handoff:

1. Run Japanize: `pnpm run cli`
2. Navigate to translate screen: `/translate --cooked`
3. Press Enter to activate input
4. Observe that the input cursor appears at the specified location (row 10, col 2)
5. Type Japanese text using IME
6. Verify IME composition and candidate windows work
7. Press Enter to submit
8. Verify input line is cleared and UI is restored

### Adjusting Cursor Position

If the cursor position is not accurate:
1. Note the actual row where the input field appears
2. Adjust `cursorRow` in GrammarTranslate.tsx
3. Common adjustments:
   - Too low: Decrease `cursorRow` (e.g., from 10 to 9)
   - Too high: Increase `cursorRow` (e.g., from 10 to 11)
   - Too far right: Decrease `cursorCol` (e.g., from 2 to 1)
   - Too far left: Increase `cursorCol` (e.g., from 2 to 3)

## Future Improvements

1. **Precise Position Tracking**: Use a more accurate method to determine cursor position (e.g., render-time tracking)
2. **Dynamic Header/Footer Heights**: Allow components to report their actual rendered height
3. **Visual Feedback**: Show a subtle indicator of where input will appear
4. **Fallback Mode**: Automatically disable handoff if positioning is unreliable
