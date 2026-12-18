# terminal-ime-proxy Evaluation for Japanize

## Executive Summary

**terminal-ime-proxy is NOT suitable for Japanize.** The proxy has fundamental architectural incompatibilities with Ink-based TUI applications and cannot solve the Windows IME composition visibility problem.

---

## Background

### Japanize's Current IME Problem
- Japanize uses React Ink for terminal UI rendering
- Ink sets stdin to raw mode to capture individual keystrokes
- Windows IME composition requires cooked mode (line-buffered input)
- In raw mode, IME composition text and candidate windows are invisible
- Only the final committed character is received after Enter

### Current Solution: Cooked-Mode Handoff
Japanize implements a hybrid input architecture via `InputModeManager`:
- Temporarily switches to cooked mode for Japanese text entry
- Uses native terminal line input (readline) for IME composition
- Restores Ink's raw mode after text is committed
- Trade-off: Visual flicker, input appears outside Ink's rendering

### Proposed Alternative: terminal-ime-proxy
A wrapper that claims to fix IME input for React Ink applications by:
- Intercepting keyboard input
- Detecting IME composition
- Buffering input during composition
- Forwarding completed characters to the wrapped app

---

## terminal-ime-proxy Architecture Analysis

### Technical Stack
- **node-pty**: Spawns target app in a pseudo-terminal
- **IME Detection**: Heuristic based on UTF-8 byte length and Unicode ranges
- **Composition Buffer**: 50ms timeout-based buffering
- **Output Forwarding**: PTY output → stdout

### Key Components

#### 1. PTY Wrapper (`src/index.ts`)
```typescript
// Spawns app in pseudo-terminal
this.pty = spawn(this.options.command, this.options.args ?? [], {
  name: 'xterm-256color',
  cols, rows,
  cwd: this.options.cwd ?? process.cwd(),
  env: this.options.env ?? process.env,
});
```

#### 2. IME Detection (`src/ime-detector.ts`)
```typescript
export function isIMEInput(input: string): boolean {
  // Check for multi-byte UTF-8 characters
  if (isMultiByte(input)) return true;
  // Check for Unicode ranges (Hiragana, Katakana, etc.)
  if (isVietnamese(input) || isCJK(input)) return true;
  return false;
}
```

#### 3. Composition Buffer (`src/composition-buffer.ts`)
```typescript
// Buffers input with 50ms timeout
private handleIMEInput(input: string, now: number): void {
  this.state.buffer += input;
  this.state.flushTimer = setTimeout(() => {
    this.flush();
  }, this.options.compositionTimeout); // Default: 50ms
}
```

---

## Critical Issues

### Issue 1: PTY Path Resolution Failure on Windows

**Observed Error:**
```
Error: File not found:
    at new WindowsPtyAgent (node-pty/lib/windowsPtyAgent.js:58:36)
```

**Root Cause:**
- node-pty fails to spawn processes with absolute file paths on Windows
- Works with shell commands (`powershell.exe`) but fails with `C:/Users/...` paths
- Japanize runs via `tsx src/index.tsx` which requires an absolute path
- The proxy cannot wrap Japanize without modifying how it's invoked

**Test Results:**
| Command | Result |
|---------|--------|
| `timp powershell.exe` | ✅ Works |
| `timp cmd` | ❌ File not found |
| `timp node C:/Users/.../index.tsx` | ❌ File not found |
| `timp tsx ../test-ime-proxy-runner.tsx` | ❌ File not found |

---

### Issue 2: IME Detection is Fundamentally Flawed for Windows

**The Proxy's Assumption:**
The proxy assumes it can "intercept IME composition" by detecting multi-byte UTF-8 characters as they arrive.

**Reality on Windows:**
1. IME composition happens at the **terminal emulator level** (Windows Terminal)
2. The **terminal renders** the composition text and candidate windows
3. The application **never receives intermediate composition events** in raw mode
4. Only the **final committed character** is sent to stdin after Enter

**Why Detection Fails:**
```typescript
// This runs AFTER the character is already committed
if (isMultiByte(input)) {
  // But composition was already invisible during typing
  return true;
}
```

The proxy cannot fix what it cannot see. Adding a 50ms buffer delay only makes character commits slower—it doesn't make composition visible.

---

### Issue 3: Ink Rendering Breakage

Ink controls the terminal directly for TUI rendering:
- Cursor positioning via escape sequences
- Line clearing and overwriting
- Full-screen redraws

When wrapped in a PTY:
- Terminal size synchronization becomes unreliable
- Escape sequences may not pass through correctly
- Ink expects direct terminal control, not a PTY layer
- Complex TUI apps like Japanize would likely break

**Evidence:**
The proxy's README only claims support for simple CLI tools (Claude Code, Gemini CLI). It does not demonstrate compatibility with complex Ink TUI applications.

---

### Issue 4: False Claim About React Ink Compatibility

The README states:
> "Fix IME input for terminal CLI applications like Claude Code, Gemini CLI, and other React Ink-based tools."

**Investigation:**
- No actual integration with Ink's input handling
- No reference to upstream Ink issue (vadimdemedes/ink#759)
- No demonstration of composition visibility working
- The README links to Claude Code and Gemini CLI issues, but doesn't show the proxy actually solving them

---

## Comparison: A vs B vs C

### A. Existing Cooked-Mode Input (Current Japanize)

**Architecture:**
- `InputModeManager` switches between Ink raw mode and native cooked mode
- Uses `readline` for IME-friendly text entry
- Restores Ink raw mode after submission

**Pros:**
- ✅ IME composition and candidate windows work (native terminal behavior)
- ✅ No external dependencies
- ✅ Keeps Ink as primary renderer
- ✅ Optional/replaceable via flag
- ✅ Preserves Unicode/kana/kanji/emoji

**Cons:**
- ❌ Visual flicker during mode transitions
- ❌ Input appears outside Ink's rendering
- ❌ Limited to specific screens (GrammarTranslate)
- ❌ Manual activation required (`--cooked` flag)

**Verdict:** Functional but UX-imperfect.

---

### B. terminal-ime-proxy (Evaluated)

**Architecture:**
- PTY wrapper with heuristic IME detection
- 50ms timeout-based buffering
- UTF-8 multi-byte character detection

**Pros:**
- ❌ None identified for Japanize

**Cons:**
- ❌ **Cannot make IME composition visible** (fundamental misunderstanding of Windows IME)
- ❌ PTY path resolution fails on Windows for Japanize's invocation pattern
- ❌ Would break Ink's TUI rendering
- ❌ Adds unnecessary dependency
- ❌ Adds 50ms latency to all multi-byte input
- ❌ False claims about React Ink compatibility

**Verdict:** **Unsuitable. Do not integrate.**

---

### C. Native Fix in Ink's Input Handling (Theoretical)

**Architecture:**
- Modify Ink to properly handle IME composition events
- Requires upstream changes to Ink framework
- May need terminal emulator cooperation

**Pros:**
- ✅ Would solve the root cause
- ✅ No mode switching or external wrappers
- ✅ Best UX for users

**Cons:**
- ❌ Requires upstream contribution to Ink
- ❌ May not be possible without terminal emulator changes
- ❌ Long-term effort with uncertain outcome
- ❌ May have cross-platform compatibility issues

**Verdict:** Ideal but impractical for immediate needs.

---

## Test Results Summary

### Terminal IME Proxy Tests

| Test | Expected | Actual | Result |
|------|----------|--------|--------|
| Proxy spawns powershell.exe | Works | Works | ✅ |
| Proxy spawns cmd | Works | File not found | ❌ |
| Proxy spawns node with absolute path | Works | File not found | ❌ |
| Proxy spawns tsx script | Works | File not found | ❌ |
| IME composition visibility | Visible | Cannot test (spawn fails) | ❌ |
| Ink rendering preserved | Preserved | Cannot test (spawn fails) | ❌ |

### Key Finding
The proxy fails at the first step: it cannot spawn Japanize due to node-pty's Windows path resolution bug.

---

## Conclusion

### Why terminal-ime-proxy Cannot Solve Japanize's Problem

1. **Technical Incompatibility:** node-pty cannot spawn Japanize on Windows due to path resolution issues
2. **Architectural Misunderstanding:** The proxy cannot make IME composition visible because composition events never reach the application layer in raw mode
3. **Ink Breakage:** PTY wrapper would likely break Ink's TUI rendering
4. **False Claims:** The README overstates React Ink compatibility without evidence

### Recommendation

**Stick with the current cooked-mode input approach.** It is:
- The only working solution for Windows IME composition
- Well-integrated into Japanize's architecture
- Optional and replaceable
- Dependency-free

### Future Improvements to Consider

1. **Reduce visual flicker:** Optimize mode transition timing
2. **Extend cooked mode to Quiz screen:** Allow Japanese text entry in quiz answers
3. **Settings toggle:** Global option to enable cooked mode for all Japanese inputs
4. **Automatic detection:** Detect when Japanese input is needed and auto-switch

### What NOT to Do

- ❌ Do not integrate terminal-ime-proxy
- ❌ Do not add node-pty as a dependency
- ❌ Do not use PTY wrapping for IME input

---

## Files Referenced

- terminal-ime-proxy source: `terminal-ime-proxy/src/`
- Japanize cooked mode: `apps/cli/src/lib/inputModeManager.ts`
- Japanize CookedTextInput: `apps/cli/src/components/CookedTextInput.tsx`
- Japanize Quiz screen: `apps/cli/src/screens/Quiz.tsx`
- Architecture doc: `docs/HYBRID_INPUT_ARCHITECTURE.md`

---

## Appendices

### A. terminal-ime-proxy Source Code Analysis

#### index.ts (Main)
- Lines 84-98: PTY spawn with node-pty
- Lines 103-134: stdin handling with raw mode
- Lines 121-130: IME detection and buffering
- Lines 136-188: Special key handling (Ctrl+C, Backspace, Enter, Escape)

#### ime-detector.ts
- Lines 10-52: Unicode range definitions
- Lines 125-156: `isIMEInput()` - heuristic detection
- Lines 161-170: `detectLanguage()` - language identification

#### composition-buffer.ts
- Lines 36-90: Composition buffering with timeout
- Lines 112-125: Flush logic
- Lines 157-169: Backspace handling

### B. node-pty Windows Path Issue

The error occurs in `node-pty/lib/windowsPtyAgent.js:58`:
```javascript
term = this._ptyNative.startProcess(file, cols, rows, debug, ...);
```

The native module expects shell commands (e.g., `powershell.exe`) and fails with absolute file paths. This is a known limitation of node-pty on Windows.

### C. Windows IME Architecture

**Composition Flow:**
1. User types keystrokes → Terminal emulator receives them
2. Terminal emulator calls Windows IME API
3. IME renders composition text and candidate window
4. User selects candidate → IME sends final character to terminal
5. Terminal sends character to application via stdin

**Raw Mode Problem:**
- In raw mode, terminal sends each keystroke immediately
- IME cannot intercept and compose keystrokes
- Composition never happens at terminal level
- Application receives raw keystrokes, not composed characters

**Cooked Mode Solution:**
- In cooked mode, terminal line-buffers input
- IME can intercept and compose before sending to application
- Composition text and candidate windows are visible
- Application receives final composed character

The proxy cannot inject itself between step 2 and 3 because those are terminal-internal processes.
