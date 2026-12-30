import type { Case } from '.';

export function previewCases(): Case[] {
  return [
    { path: 'kana', build: () => ({ run: '/kana' }), expect: { log: /Tabel kana dibuka/ } },
    { path: 'kanaquiz', build: () => ({ run: '/kanaquiz' }), expect: { log: /Kuis kana dibuka/ } },
    { path: 'kanji', build: () => ({ run: '/kanji' }), expect: { log: /belum diimplementasi.*segera hadir/ } },
    { path: 'review', build: () => ({ run: '/review' }), expect: { log: /belum diimplementasi.*segera hadir/ } },
    { path: 'sentences', build: () => ({ run: '/sentences' }), expect: { log: /belum diimplementasi.*segera hadir/ } },
  ];
}
