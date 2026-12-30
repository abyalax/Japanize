# Hybrid Input Architecture for Japanize (IME Support)

## Root Cause Analysis

### The Problem
Windows Japanese IME composition does not work in Ink's raw mode. When using Ink's TUI framework:
- Ink sets stdin to raw mode to capture individual keystrokes for interactive UI
- In raw mode, the terminal sends each keypress immediately without buffering
- Windows IME composition requires cooked mode where the terminal line-buffers input
- In raw mode, composition text is not displayed and candidate selection windows don't appear
- Only the final composed character is received after Enter

### Why This Matters
Japanese text input relies on IME (Input Method Editor) composition:
1. User types phonetic input (e.g., "nihongo" or "にほんご")
2. IME shows composition/pre-edit text (often underlined)
3. User selects from candidate windows (kanji, hiragana, katakana)
4. Final composed text is committed to the input field

In raw mode, steps 2 and 3 are invisible, making Japanese input unusable.

## Architecture

### Core Components

#### 1. InputModeManager (`src/lib/inputModeManager.ts`)
A singleton that manages switching between Ink's raw mode and native cooked mode.

**Key Features:**
- Safe transitions between raw and cooked mode
- Ensures only one component owns stdin at any time
- Transition locking to prevent concurrent mode switches
- Emergency recovery via `forceRestoreRawMode()`
- UTF-8 encoding for Unicode/kana/kanji/emoji support

**State Management:**
```typescript
interface InputModeState {
  mode: InputMode; // 'raw' | 'cooked'
  activeCookedSession: ReadlineInterface | null;
  stdinWasRaw: boolean;
}
```

#### 2. CookedTextInput Component (`src/components/CookedTextInput.tsx`)
React component that uses cooked mode for IME-friendly input.

**Usage:**
```tsx
<CookedTextInput
  placeholder="Type Japanese text..."
  onSubmit={(value) => console.log(value)}
  onCancel={() => console.log('cancelled')}
  active={true}
/>
```

**Behavior:**
- When `active=true`, switches to cooked mode and lets terminal handle input
- When in cooked mode, the terminal handles rendering (IME windows work)
- On submit/cancel, restores Ink's raw mode
- Shows minimal indicator while in cooked mode

#### 3. Integration with GrammarTranslate
The GrammarTranslate screen can now use cooked mode via the `--cooked` flag.

**Command:**
```
/translate --cooked
/translate id-ja --cooked g01 5
```

## Implementation Details

### Mode Transition Flow

```
User activates input field
         ↓
InputModeManager.enterCookedMode()
         ↓
Save: stdinWasRaw = (stdin as any).isRaw
         ↓
Disable: stdin.setRawMode(false)
         ↓
State: mode = 'cooked'
         ↓
Create: readline interface
         ↓
Emit: prompt
         ↓
User types (IME composition works!)
         ↓
Enter / Cancel
         ↓
restoreRawMode()
         ↓
Close: readline interface
         ↓
Restore: stdin.setRawMode(stdinWasRaw)
         ↓
State: mode = 'raw'
```

### Safety Guarantees

1. **Finally Blocks**: All mode transitions use try/finally to ensure state restoration
2. **Transition Locking**: Prevents concurrent mode switches
3. **Error Recovery**: Attempts to restore raw mode even on errors
4. **Emergency Recovery**: `forceRestoreRawMode()` for critical failures

### Unicode Support

- UTF-8 encoding is set for cooked mode
- Preserves hiragana, katakana, kanji, emoji
- Handles pasted multi-character chunks
- Strips terminal escape sequences from input

## Known Limitations

### Current Limitations

1. **Visual Flicker**: Switching between raw and cooked mode may cause visual flicker as Ink's rendering pauses
2. **No In-Place Editing**: Cooked mode uses the terminal's native line editor, not Ink's renderer
3. **Limited to GrammarTranslate**: Currently only integrated with the translate exercise
4. **Manual Activation**: Requires `--cooked` flag or explicit activation

### Future Improvements

1. **Automatic Detection**: Detect when Japanese input is needed and auto-switch
2. **Cursor Positioning**: Park the real terminal cursor at the input cell for better IME anchoring
3. **Quiz Integration**: Add cooked mode to Quiz typed input
4. **Settings Toggle**: Add a global setting to enable cooked mode for all Japanese inputs
5. **IME Proxy**: As an alternative, implement an IME proxy that handles composition in raw mode

## Testing

### Manual Testing Checklist

1. **Microsoft Japanese IME Composition**
   - [ ] Type phonetic input (romaji or kana)
   - [ ] Verify composition text is displayed
   - [ ] Verify candidate selection windows appear
   - [ ] Test canceling composition (Escape)
   - [ ] Test backspace during composition
   - [ ] Test Enter to commit

2. **Unicode Support**
   - [ ] Type hiragana (e.g., こんにちは)
   - [ ] Type katakana (e.g., コンニチハ)
   - [ ] Type kanji (e.g., 日本語)
   - [ ] Type emoji (e.g., 👋 🇯🇵)
   - [ ] Paste multi-character text

3. **Terminal Compatibility**
   - [ ] Windows Terminal
   - [ ] VS Code integrated terminal
   - [ ] Command Prompt
   - [ ] PowerShell

4. **Error Recovery**
   - [ ] Test Ctrl+C during input
   - [ ] Test abrupt termination
   - [ ] Verify raw mode is restored

### Test Commands

```bash
# Run the CLI
npm run dev

# In the app, run:
/translate --cooked

# Or with specific pattern:
/translate id-ja --cooked g01 5
```

## Usage

### For Users

To use IME-friendly input for grammar translation exercises:

1. Start the CLI: `npm run dev`
2. Run: `/translate --cooked`
3. Press Enter to activate cooked mode input
4. Type Japanese text using your IME
5. Press Enter to submit, Esc to cancel

### For Developers

To add cooked mode support to other screens:

1. Import `CookedTextInput`:
   ```tsx
   import { CookedTextInput } from '../components/CookedTextInput.js';
   ```

2. Replace `TextInput` with `CookedTextInput`:
   ```tsx
   <CookedTextInput
     placeholder="Type..."
     onSubmit={(value) => handleSubmit(value)}
     onCancel={() => handleCancel()}
     active={showInput}
   />
   ```

3. Manage activation state (e.g., on Enter key):
   ```tsx
   useInput((input, key) => {
     if (key.return && !showInput) {
       setShowInput(true);
     }
   });
   ```

## Files Changed

### New Files
- `apps/cli/src/lib/inputModeManager.ts` - Core mode management
- `apps/cli/src/components/CookedTextInput.tsx` - React component
- `apps/cli/test-cooked-input.ts` - Proof of concept test

### Modified Files
- `apps/cli/src/screens/GrammarTranslate.tsx` - Added cooked mode support
- `apps/cli/src/lib/grammar.ts` - Added `useCookedMode` to GrammarParams
- `apps/cli/src/lib/commands.ts` - Updated translate command usage
- `apps/cli/src/App.tsx` - Pass useCookedMode prop

## References

- [Ink Raw Mode Documentation](https://github.com/vadimdemedes/ink)
- [Windows IME Raw Mode Issue](https://github.com/Hmbown/Codewhale/issues/2613)
- [Mercury Agent CJK Input Fix](https://github.com/cosmicstack-labs/mercury-agent/pull/66)
- [ink-text-input IME Issue](https://github.com/vadimdemedes/ink-text-input/issues/91)
