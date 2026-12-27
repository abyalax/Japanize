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
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      width="22"
      height="22"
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
