import { type DOMElement, measureElement } from 'ink';
import { useCallback, useEffect, useRef, useState } from 'react';

/** 'bottom' follows new content; a number is a manual scroll offset from the top. */
export type ScrollMode = 'top' | 'bottom' | number;

export interface Viewport {
  /** visible lines between header and footer */
  height: number;
  mode: ScrollMode;
  outerRef: React.RefObject<DOMElement | null>;
  contentRef: React.RefObject<DOMElement | null>;
  toTop(): void;
  toBottom(): void;
  scrollBy(lines: number): void;
}

const heightOf = (ref: React.RefObject<DOMElement | null>) => (ref.current ? measureElement(ref.current).height : 0);

export function useViewportState(estimate: number, initialMode: ScrollMode): Viewport {
  const outerRef = useRef<DOMElement>(null);
  const contentRef = useRef<DOMElement>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  const [mode, setMode] = useState<ScrollMode>(initialMode);
  const maxOffset = () => Math.max(0, heightOf(contentRef) - heightOf(outerRef));

  // After every commit: the layout is computed, so follow resizes and clamp a manual offset.
  useEffect(() => {
    const height = heightOf(outerRef);
    if (height > 0 && height !== measured) setMeasured(height);
    if (typeof mode === 'number' && mode > maxOffset()) setMode('bottom');
  });

  const toTop = useCallback(() => setMode('top'), []);
  const toBottom = useCallback(() => setMode('bottom'), []);
  const scrollBy = (lines: number) => {
    const max = maxOffset();
    if (max === 0) return;
    setMode((current) => {
      const from = current === 'top' ? 0 : current === 'bottom' ? max : Math.min(current, max);
      const next = Math.min(Math.max(from + lines, 0), max);
      if (next === max) return 'bottom';
      return next === 0 ? 'top' : next;
    });
  };

  return { height: measured ?? estimate, mode, outerRef, contentRef, toTop, toBottom, scrollBy };
}
