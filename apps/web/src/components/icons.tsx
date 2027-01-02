/** Ikon outline 22px stroke 2; path disalin dari artboard desain. */
const PATHS = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  back: 'M15 5l-7 7 7 7',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
  words: 'M4 4h12a3 3 0 013 3v13H7a3 3 0 01-3-3z',
  play: 'M8 5l11 7-11 7z',
  review: 'M4 12a8 8 0 0114-5l2 2V4M20 12a8 8 0 01-14 5l-2-2v5',
  stats: 'M5 20V10M12 20V4M19 20v-7',
  sound: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
  sparkle: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  learn: 'M3 6l9-3 9 3-9 3zM7 9v7c3 2 7 2 10 0V9',
  sentences: 'M4 6h16M4 12h16M4 18h9',
  grammar: 'M6 4h12v16H6zM9 4v16',
  patterns: 'M4 4h7v7H4zM13 13h7v7h-7z',
  build: 'M4 20l9-9M14 4l6 6-3 3-6-6z',
  translate: 'M4 6h9M8 4v2c0 5-2 8-4 9M13 20l4-9 4 9M14 17h6',
  pola: 'M12 3v18M3 12h18',
  kana: 'M5 19L12 5l7 14M8 14h8',
  kanaquiz: 'M5 5h14v14H5zM9 12l2 2 4-4',
  kanji: 'M4 8h16M12 4v16M7 20l5-9 5 9',
  history: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3 2',
  weak: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  listening: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z',
  gstats: 'M4 20h16M6 16l4-5 3 3 5-7',
  settings: 'M4 7h16M4 17h16M9 4v6M15 14v6',
  help: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.01',
  panel: 'M4 5h16v14H4zM10 5v14',
  moon: 'M21 13A9 9 0 1111 3a7 7 0 0010 10z',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
