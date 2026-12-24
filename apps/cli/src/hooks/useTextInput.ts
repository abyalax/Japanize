import { getBoundingClientRect, useOnDrag, useOnPress, useOnRelease } from '@ink-tools/ink-mouse';
import type { Key } from 'ink';
import { type DOMElement, useInput, useStdout } from 'ink';
import { useEffect, useRef, useState } from 'react';
import { terminalWidth } from '../lib/terminalText.js';
import { setTextInputFocus } from '../lib/textInputFocus.js';

export interface UseTextInputOptions {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  focus?: boolean;
}

export interface TextInputState {
  chars: string[];
  cursor: number;
  selection: readonly [number, number] | null;
  inputRef: React.RefObject<DOMElement | null>;
}

interface Editor {
  chars: string[];
  cursor: number;
  selection: readonly [number, number] | null;
  setCursor: (cursor: number) => void;
  setSelectionAnchor: React.Dispatch<React.SetStateAction<number | null>>;
  update: (chars: string[], cursor: number) => void;
  copy: (remove: boolean) => void;
}

function moveWordLeft(chars: string[], from: number): number {
  let cursor = from;
  while (cursor > 0 && /\s/.test(chars[cursor - 1] ?? '')) cursor--;
  while (cursor > 0 && !/\s/.test(chars[cursor - 1] ?? '')) cursor--;
  return cursor;
}

function moveWordRight(chars: string[], from: number): number {
  let cursor = from;
  while (cursor < chars.length && /\s/.test(chars[cursor] ?? '')) cursor++;
  while (cursor < chars.length && !/\s/.test(chars[cursor] ?? '')) cursor++;
  return cursor;
}

function handleClipboardShortcut(input: string, key: Key, editor: Editor): boolean {
  if (!key.ctrl && !key.meta) return false;
  const shortcut = input.toLowerCase();
  if (shortcut === 'a') {
    editor.setSelectionAnchor(0);
    editor.setCursor(editor.chars.length);
  } else if (shortcut === 'c') editor.copy(false);
  else if (shortcut === 'x') editor.copy(true);
  else if (shortcut === 'v') return true;
  else return false;
  return true;
}

function handleMovement(key: Key, editor: Editor): boolean {
  if (!key.leftArrow && !key.rightArrow && !key.home && !key.end) return false;
  let next = key.home ? 0 : key.end ? editor.chars.length : editor.cursor + (key.leftArrow ? -1 : 1);
  if (key.ctrl || key.meta) {
    next = key.leftArrow ? moveWordLeft(editor.chars, editor.cursor) : moveWordRight(editor.chars, editor.cursor);
  } else if (editor.selection && !key.shift && !key.home && !key.end) {
    next = key.leftArrow ? editor.selection[0] : editor.selection[1];
  }
  editor.setCursor(Math.max(0, Math.min(editor.chars.length, next)));
  editor.setSelectionAnchor(key.shift ? (anchor) => anchor ?? editor.cursor : null);
  return true;
}

function handleDeletion(key: Key, editor: Editor): boolean {
  if (!key.backspace && !key.delete) return false;
  const hasSelection = editor.selection !== null && editor.selection[0] !== editor.selection[1];
  if (hasSelection && editor.selection) {
    editor.update(
      [...editor.chars.slice(0, editor.selection[0]), ...editor.chars.slice(editor.selection[1])],
      editor.selection[0],
    );
  } else if ((key.ctrl || key.meta) && key.backspace && editor.cursor > 0) {
    const start = moveWordLeft(editor.chars, editor.cursor);
    editor.update([...editor.chars.slice(0, start), ...editor.chars.slice(editor.cursor)], start);
  } else if ((key.ctrl || key.meta) && key.delete && editor.cursor > 0) {
    const start = moveWordLeft(editor.chars, editor.cursor);
    editor.update([...editor.chars.slice(0, start), ...editor.chars.slice(editor.cursor)], start);
  } else if ((key.backspace || key.delete) && editor.cursor > 0) {
    editor.update([...editor.chars.slice(0, editor.cursor - 1), ...editor.chars.slice(editor.cursor)], editor.cursor - 1);
  }
  return true;
}

function handleEditShortcut(input: string, key: Key, editor: Editor): boolean {
  if (!key.ctrl && !key.meta) return false;
  if (input.toLowerCase() === 'd') {
    if (editor.cursor < editor.chars.length) {
      editor.update([...editor.chars.slice(0, editor.cursor), ...editor.chars.slice(editor.cursor + 1)], editor.cursor);
    }
    return true;
  }
  if (input.toLowerCase() === 'h') {
    const start = moveWordLeft(editor.chars, editor.cursor);
    editor.update([...editor.chars.slice(0, start), ...editor.chars.slice(editor.cursor)], start);
    return true;
  }
  if (input.toLowerCase() === 'u') {
    editor.update(editor.chars.slice(editor.cursor), 0);
    return true;
  }
  if (input.toLowerCase() === 'w') {
    const start = moveWordLeft(editor.chars, editor.cursor);
    editor.update([...editor.chars.slice(0, start), ...editor.chars.slice(editor.cursor)], start);
    return true;
  }
  return false;
}

function insertText(input: string, key: Key, editor: Editor): void {
  if (key.ctrl || key.meta || key.escape || key.tab || !input) return;
  const inserted = Array.from(input.replace(/[\r\n]/g, ''));
  if (inserted.length === 0) return;
  const start = editor.selection?.[0] ?? editor.cursor;
  const end = editor.selection?.[1] ?? editor.cursor;
  editor.update([...editor.chars.slice(0, start), ...inserted, ...editor.chars.slice(end)], start + inserted.length);
}

function useTextInputKeyboard(editor: Editor, value: string, onSubmit: (value: string) => void, focus: boolean): void {
  useInput(
    (input, key) => {
      if (key.return) return onSubmit(value);
      if (handleClipboardShortcut(input, key, editor)) return;
      if (handleMovement(key, editor)) return;
      if (handleDeletion(key, editor)) return;
      if (handleEditShortcut(input, key, editor)) return;
      insertText(input, key, editor);
    },
    { isActive: focus },
  );
}

function useTextInputMouse(
  inputRef: React.RefObject<DOMElement | null>,
  chars: string[],
  setCursor: (cursor: number) => void,
  setSelectionAnchor: React.Dispatch<React.SetStateAction<number | null>>,
  active: boolean,
): void {
  const dragAnchor = useRef<number | null>(null);
  const dragStartX = useRef<number | null>(null);
  const indexAtMouse = (x: number): number => {
    const rect = getBoundingClientRect(inputRef.current);
    if (!rect) return chars.length;
    const targetWidth = Math.max(0, x - rect.left - 1);
    let width = 0;
    for (let index = 0; index < chars.length; index++) {
      width += terminalWidth(chars[index] ?? '');
      if (targetWidth < width) return index;
    }
    return chars.length;
  };
  const cursorAtMouse = (x: number): number => {
    const rect = getBoundingClientRect(inputRef.current);
    if (!rect) return chars.length;
    const targetWidth = Math.max(0, x - rect.left - 1);
    let width = 0;
    for (let index = 0; index < chars.length; index++) {
      const nextWidth = width + terminalWidth(chars[index] ?? '');
      if (targetWidth < nextWidth) return targetWidth - width >= (nextWidth - width) / 2 ? index + 1 : index;
      width = nextWidth;
    }
    return chars.length;
  };

  useOnPress(
    inputRef,
    active
      ? (event) => {
          const next = cursorAtMouse(event.x);
          dragAnchor.current = indexAtMouse(event.x);
          dragStartX.current = event.x;
          setSelectionAnchor(null);
          setCursor(next);
        }
      : null,
  );
  useOnDrag(
    inputRef,
    active
      ? (event) => {
          if (dragAnchor.current === null) return;
          const anchor =
            dragStartX.current !== null && event.x < dragStartX.current
              ? Math.min(chars.length, dragAnchor.current + 1)
              : dragAnchor.current;
          setSelectionAnchor(anchor);
          setCursor(cursorAtMouse(event.x));
        }
      : null,
  );
  useOnRelease(
    inputRef,
    active
      ? () => {
          dragAnchor.current = null;
          dragStartX.current = null;
        }
      : null,
  );
}

export function useTextInput({ value, onChange, onSubmit, focus = true }: UseTextInputOptions): TextInputState {
  const { stdout } = useStdout();
  const inputRef = useRef<DOMElement>(null);
  const chars = Array.from(value);
  const [cursor, setCursor] = useState(chars.length);
  const [selectionAnchor, setSelectionAnchor] = useState<number | null>(null);
  const expectedValue = useRef(value);
  const focusToken = useRef({});

  useEffect(() => {
    setTextInputFocus(focusToken.current, focus);
    return () => setTextInputFocus(focusToken.current, false);
  }, [focus]);

  useEffect(() => {
    if (expectedValue.current !== value) setCursor(Array.from(value).length);
    expectedValue.current = value;
    setSelectionAnchor(null);
  }, [value]);

  const update = (nextChars: string[], nextCursor: number) => {
    const next = nextChars.join('');
    expectedValue.current = next;
    setCursor(nextCursor);
    setSelectionAnchor(null);
    onChange(next);
  };
  const selection =
    selectionAnchor === null ? null : ([Math.min(cursor, selectionAnchor), Math.max(cursor, selectionAnchor)] as const);
  const copy = (remove: boolean) => {
    if (!selection || selection[0] === selection[1]) return;
    const selectedText = chars.slice(selection[0], selection[1]).join('');
    stdout.write(`\u001b]52;c;${Buffer.from(selectedText, 'utf8').toString('base64')}\u0007`);
    if (remove) update([...chars.slice(0, selection[0]), ...chars.slice(selection[1])], selection[0]);
  };
  const editor: Editor = { chars, cursor, selection, setCursor, setSelectionAnchor, update, copy };

  useTextInputKeyboard(editor, value, onSubmit, focus);
  useTextInputMouse(inputRef, chars, setCursor, setSelectionAnchor, focus);

  return { chars, cursor, selection, inputRef };
}
