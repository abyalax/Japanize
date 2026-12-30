import { Box, Text } from 'ink';
import { useEffect, useState } from 'react';

const FRAMES = [
  ['⠀⠃', '⠈⠃', '⠋⣠', '⠀⠙', '⠤⠄', '⠇'],
  ['⠈⠃', '⠈⠃', '⠋⣠', '⠀⠙', '⠤⠄', '⠇'],
  ['⠈⠃', '⠈⠃', '⠉⣠', '⠈⠙', '⠤⠄', '⠇'],
  ['⠀⠃', '⠈⠃', '⠋⣠', '⠀⠙', '⠤⠄', '⠇'],
];

const FRAME_INTERVAL = 180;

interface AnimatedSpriteProps {
  color?: string;
}

export function AnimatedSprite({ color = 'cyan' }: AnimatedSpriteProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((current) => (current + 1) % FRAMES.length);
    }, FRAME_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  return (
    <Box flexDirection="column">
      {FRAMES[frame].map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: frames contain identical lines within each frame; index ensures unique keys
        <Text key={`frame-${frame}-${index}`} color={color}>
          {line}
        </Text>
      ))}
    </Box>
  );
}
