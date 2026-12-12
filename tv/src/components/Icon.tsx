import Svg, { Path } from 'react-native-svg'

// 24px, 2px-stroke glyphs: loader, circle and the arrows from the design-system icons.ts (arrow-down is
// arrow-up mirrored), radio from the web client's lockinIcons.ts, wifi-off from the Figma icon set (the TV / 07 chip).
// Rectangles are written as paths.
const PATHS = {
  'arrow-up': ['M5 12L12 5L19 12', 'M12 19V5'],
  'arrow-down': ['M5 12L12 19L19 12', 'M12 5V19'],
  'arrow-left': ['m12 19-7-7 7-7', 'M19 12H5'],
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  loader: ['M21 12a9 9 0 1 1-6.219-8.56'],
  circle: [
    'M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z',
  ],
  radio: [
    'M4.90001 19.1C1.00001 15.2 1.00001 8.80002 4.90001 4.90002',
    'M7.8 16.2C5.5 13.9 5.5 10.1 7.8 7.70001',
    'M14 12C14 13.1046 13.1046 14 12 14C10.8954 14 10 13.1046 10 12C10 10.8954 10.8954 10 12 10C13.1046 10 14 10.8954 14 12Z',
    'M16.2 7.79999C18.5 10.1 18.5 13.9 16.2 16.3',
    'M19.1 4.90002C23 8.80002 23 15.1 19.1 19',
  ],
  'wifi-off': [
    'M12 20h.01',
    'M8.5 16.429a5 5 0 0 1 7 0',
    'M5 12.859a10 10 0 0 1 5.17-2.69',
    'M19 12.859a10 10 0 0 0-2.007-1.523',
    'M2 8.82a15 15 0 0 1 4.177-2.643',
    'M22 8.82a15 15 0 0 0-11.288-3.764',
    'M2 2l20 20',
  ],
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  )
}
