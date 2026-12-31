import { kana } from '@japanize/core';
import type { BuilderPiece } from '@japanize/grammar';

/** First unused piece whose kana/romaji form extends the final typed word. */
export function builderSuggestion(input: string, pieces: readonly BuilderPiece[]): string | null {
  return builderSuggestions(input, pieces)[0] ?? null;
}

export function builderSuggestions(input: string, pieces: readonly BuilderPiece[]): string[] {
  const prefix = input.trimEnd().split(/\s+/).at(-1) ?? '';
  if (!prefix) return [];
  const normalizedPrefix = kana.canonJa(prefix, { romaji: true });
  const usedTexts = input
    .trim()
    .split(/\s+/)
    .slice(0, -1)
    .map((word) => kana.canonJa(word, { romaji: true }));
  const used = new Set(usedTexts);
  return pieces
    .filter((piece) => {
      const text = kana.canonJa(piece.text);
      return !used.has(text) && text.startsWith(normalizedPrefix);
    })
    .map((piece) => piece.text);
}

/** Resolve a typed full sentence to unique builder piece ids, supporting kana or romaji. */
export function resolveBuilderInput(input: string, pieces: readonly BuilderPiece[]): number[] | null {
  const target = kana.canonJa(input, { romaji: true });
  const find = (remaining: readonly BuilderPiece[], rest: string): BuilderPiece[] | null => {
    if (!rest) return remaining.length === 0 ? [] : null;
    for (const piece of remaining) {
      const text = kana.canonJa(piece.text);
      if (!rest.startsWith(text)) continue;
      const next = find(
        remaining.filter((candidate) => candidate.id !== piece.id),
        rest.slice(text.length),
      );
      if (next) return [piece, ...next];
    }
    return null;
  };
  return find(pieces, target)?.map((piece) => piece.id) ?? null;
}
