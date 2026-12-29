import { useEffect, useRef } from 'react';
import { TextInput, type TextInputProps } from './TextInput';

/** Isian jawaban latihan: langsung fokus, tanpa bantuan ketik dari browser. */
export function AnswerInput(props: Omit<TextInputProps, 'ref'>) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return <TextInput ref={input} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} {...props} />;
}
