import { tweenSteps } from '@japanize/core';
import { Text } from 'ink';
import { useEffect, useRef, useState } from 'react';
import { fmtNumber } from '../../../../shared/lib/format';
import { BAR_STEPS, FRAME_MS } from '.';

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
