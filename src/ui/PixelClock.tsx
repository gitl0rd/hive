import Svg, { Rect } from 'react-native-svg';

import { useTheme } from './ThemeContext';

// 11x11 pixel clock face: round rim, hands at ten past twelve, same pixel style as the cog.
const CLOCK = [
  '...XXXXX...',
  '..X.....X..',
  '.X...X...X.',
  'X....X....X',
  'X....X....X',
  'X....XXX..X',
  'X.........X',
  'X.........X',
  '.X.......X.',
  '..X.....X..',
  '...XXXXX...',
];

/** Focus-timer clock, `size` px square, crisp pixels. Decorative: label the button around it. */
export function PixelClock({ size = 22, color }: { size?: number; color?: string }) {
  const theme = useTheme();
  const fill = color ?? theme.screen;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 11 11"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {CLOCK.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === 'X' ? (
            <Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
          ) : null,
        ),
      )}
    </Svg>
  );
}
