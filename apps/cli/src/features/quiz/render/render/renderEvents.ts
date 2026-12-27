import { list, type Row, str } from '.';

export function renderEvents(events: Row[], indent = '     '): string[] {
  return events
    .filter((e) => e.type === 'hint' || e.type === 'notice' || e.type === 'reveal' || e.type === 'ignored')
    .map((e) => {
      const detail =
        e.type === 'reveal'
          ? list(e.answer)
          : e.type === 'hint' && e.piece !== undefined
            ? `petunjuk: ${str(e.piece) || '(tidak ada)'}${e.onTrack === false ? ' — susunan menyimpang, undo/clear dulu' : ''}`
            : str(e.text ?? e.input);
      return `${indent}(${str(e.type)}) ${detail}`;
    });
}
