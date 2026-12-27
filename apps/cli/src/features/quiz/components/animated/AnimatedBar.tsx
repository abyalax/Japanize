import { progressBar, tweenSteps } from '@japanize/core';
import { Text } from 'ink';
import { useEffect, useRef, useState } from 'react';
import { PALETTE } from '../../../../shared/lib/theme';
import { BAR_STEPS, FRAME_MS } from '.';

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

  return <Text color={PALETTE.accent}>{progressBar(shown, width)}</Text>;
}
