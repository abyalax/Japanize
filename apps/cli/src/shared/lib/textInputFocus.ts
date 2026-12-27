const activeInputs = new Set<object>();

export function setTextInputFocus(token: object, focused: boolean): void {
  if (focused) activeInputs.add(token);
  else activeInputs.delete(token);
}

export function hasFocusedTextInput(): boolean {
  return activeInputs.size > 0;
}
