/**
 * Komponen animasi Ink (P3.3): bar progres yang bergerak halus, skor yang menghitung naik, dan
 * perayaan streak pada tonggak. Kurva dan langkah dihitung di @japanize/core (tweenSteps,
 * progressBar, streakMilestone); komponen ini hanya menjalankan timer.
 */
import { progressBar, streakMilestone, tweenSteps } from '@japanize/core';
import { Text } from 'ink';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { fmtNumber } from '../../lib/format.js';
import { inkColors } from '../../lib/theme.js';

const FRAME_MS = 40;
const BAR_STEPS = 6;

/** Bar progres 0..1 yang bergerak ke nilai baru, bukan melompat. */
export function AnimatedBar({ ratio, width = 24 }: { ratio: number; width?: number }): React.JSX.Element {
  const [shown, setShown] = useState(ratio);
  const shownRef = useRef(ratio);

  useEffect(() => {
    const steps = tweenSteps(shownRef.current, ratio, BAR_STEPS);
    let i = 0;
    const timer = setInterval(() => {
      const value = steps[i];
      i += 1;
      shownRef.current = value;
      setShown(value);
      if (i >= steps.length) clearInterval(timer);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [ratio]);

  return <Text color={inkColors.cyan}>{progressBar(shown, width)}</Text>;
}

/** Skor yang menghitung naik dari nilai sebelumnya. */
export function AnimatedScore({ value }: { value: number }): React.JSX.Element {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const steps = tweenSteps(shownRef.current, value, BAR_STEPS);
    let i = 0;
    const timer = setInterval(() => {
      const next = steps[i];
      i += 1;
      shownRef.current = next;
      setShown(next);
      if (i >= steps.length) clearInterval(timer);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [value]);

  return <Text>{`skor ${fmtNumber(shown)}`}</Text>;
}

const BURST_COLORS = ['yellow', 'magenta', 'cyan', 'green', 'red'] as const;
const BURST_FRAMES = 8;

/** Perayaan singkat saat streak mencapai tonggak (3, 5, 10, 20, 50): teks berkedip warna-warni. */
export function StreakBurst({ streak }: { streak: number }): React.JSX.Element | null {
  const milestone = streakMilestone(streak);
  const [frame, setFrame] = useState<number | null>(null);

  useEffect(() => {
    if (milestone === null) return;
    let f = 0;
    setFrame(0);
    const timer = setInterval(() => {
      f += 1;
      if (f >= BURST_FRAMES) {
        clearInterval(timer);
        setFrame(null);
      } else {
        setFrame(f);
      }
    }, 120);
    return () => clearInterval(timer);
  }, [milestone]);

  if (milestone === null || frame === null) return null;
  return (
    <Text bold color={BURST_COLORS[frame % BURST_COLORS.length]}>
      {`  ✦ streak ×${milestone}! ✦`}
    </Text>
  );
}
