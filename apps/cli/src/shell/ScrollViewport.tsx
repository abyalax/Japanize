import { Box } from 'ink';
import type React from 'react';
import { useServices } from './services.js';
import type { Viewport } from './useViewportState.js';

export function useViewport(): Viewport {
  return useServices().viewport;
}

/**
 * Clips its content to the space between header and footer. The content is at least as tall as the
 * viewport, so short screens stay top-aligned while 'bottom' keeps the newest lines visible.
 */
export function ScrollViewport({ width, children }: { width: number; children: React.ReactNode }) {
  const { outerRef, contentRef, mode, height } = useViewport();
  return (
    <Box
      ref={outerRef}
      flexDirection="column"
      width={width}
      overflow="hidden"
      justifyContent={mode === 'bottom' ? 'flex-end' : 'flex-start'}
    >
      <Box
        ref={contentRef}
        flexDirection="column"
        flexShrink={0}
        minHeight={height}
        marginTop={typeof mode === 'number' ? -mode : 0}
      >
        {children}
      </Box>
    </Box>
  );
}
