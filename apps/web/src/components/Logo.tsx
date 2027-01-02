import { useId } from 'react';
import { useWebUi } from '@/lib/i18n';

const WAVE_RINGS = [
  { r: 8, width: 0.55, opacity: 0.45 },
  { r: 4, width: 0.55, opacity: 0.35 },
];
const RAYS = [
  '60,64 12,18 28,8',
  '60,64 40,6 54,4',
  '60,64 66,4 80,6',
  '60,64 92,8 108,18',
  '60,64 6,34 10,48',
  '60,64 114,34 110,48',
];
const TICKS = [
  [60, 2.5, 60, 8],
  [60, 112, 60, 117.5],
  [2.5, 60, 8, 60],
  [112, 60, 117.5, 60],
] as const;

/** Emblem 和習, disalin dari artboard. Id pattern dibuat unik karena logo bisa tampil dua kali. */
function Emblem() {
  const id = useId().replaceAll(':', '');
  return (
    <svg className="h-10 w-10 shrink-0" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle cx="60" cy="60" r="50" />
        </clipPath>
        <pattern id={`${id}-lattice`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0H10V10H0Z" fill="none" stroke="var(--border)" strokeWidth="0.6" opacity="0.7" />
        </pattern>
        <pattern id={`${id}-waves`} width="24" height="12" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="12" fill="var(--logo-wave)" stroke="var(--accent)" strokeWidth="0.6" opacity="0.55" />
          {WAVE_RINGS.map((ring) => (
            <circle
              key={ring.r}
              cx="12"
              cy="12"
              r={ring.r}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={ring.width}
              opacity={ring.opacity}
            />
          ))}
          {[0, 24].map((cx) => (
            <circle key={cx} cx={cx} cy="6" r="12" fill="none" stroke="var(--accent)" strokeWidth="0.5" opacity="0.3" />
          ))}
        </pattern>
      </defs>
      <circle cx="60" cy="60" r="56" fill="var(--logo-plaque)" />
      <circle cx="60" cy="60" r="54" fill="none" stroke="var(--primary)" strokeWidth="1.6" />
      <circle cx="60" cy="60" r="50.5" fill="none" stroke="var(--accent)" strokeWidth="0.8" />
      {TICKS.map(([x1, y1, x2, y2]) => (
        <line
          key={`${x1}-${y1}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="var(--primary)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ))}
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="10" y="10" width="100" height="100" fill={`url(#${id}-lattice)`} />
        <g fill="var(--logo-ray)" opacity="0.85">
          {RAYS.map((points) => (
            <polygon key={points} points={points} />
          ))}
        </g>
        <circle cx="60" cy="64" r="32" fill="var(--logo-dome)" stroke="var(--border)" strokeWidth="0.7" />
        <rect x="8" y="76" width="104" height="36" fill={`url(#${id}-waves)`} />
        <line x1="10" y1="76" x2="110" y2="76" stroke="var(--accent)" strokeWidth="0.7" opacity="0.5" />
      </g>
      <rect x="25" y="42" width="70" height="34" rx="6" fill="var(--logo-plaque)" stroke="var(--primary)" strokeWidth="1.3" />
      <rect x="28" y="45" width="64" height="28" rx="4" fill="none" stroke="var(--accent)" strokeWidth="0.6" opacity="0.7" />
      <text
        x="60"
        y="65.5"
        textAnchor="middle"
        className="font-jp"
        fontWeight="700"
        fontSize="21"
        letterSpacing="3"
        fill="var(--primary)"
      >
        和習
      </text>
    </svg>
  );
}

export function LogoButton({ onClick }: { onClick: () => void }) {
  const ui = useWebUi();
  return (
    <button type="button" aria-label={ui.returnHome} onClick={onClick} className="flex items-center gap-3 rounded-xl">
      <Emblem />
      <span className="flex flex-col text-left leading-tight">
        <span className="font-jp text-base font-semibold tracking-wide text-primary" lang="ja">
          和習
        </span>
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Japanize</span>
      </span>
    </button>
  );
}
