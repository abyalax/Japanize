import { streakMilestone } from '@japanize/core';
import { Text } from 'ink';
import { useEffect, useState } from 'react';
import { BURST_COLORS, BURST_FRAMES } from '.';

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
