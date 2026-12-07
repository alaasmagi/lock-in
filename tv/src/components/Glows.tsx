import { StyleSheet } from 'react-native'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'
import { tvLayout } from '../theme/tvScale'

export interface Glow {
  /** The blurred ellipse in the frame: top-left corner, diameter and layer blur. */
  x: number
  y: number
  size: number
  blur: number
  color: string
  opacity: number
}

/** The frames' blurred background circles, drawn as radial gradients that fade out over the blur radius. */
export function Glows({ glows }: { glows: Glow[] }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width={tvLayout.screenWidth} height={tvLayout.screenHeight} pointerEvents="none">
      <Defs>
        {glows.map((glow, index) => {
          const radius = glow.size / 2 + glow.blur
          return (
            <RadialGradient key={index} id={`glow-${index}`} cx="50%" cy="50%" r="50%">
              <Stop offset={0} stopColor={glow.color} stopOpacity={glow.opacity} />
              <Stop offset={(glow.size / 2 - glow.blur / 2) / radius} stopColor={glow.color} stopOpacity={glow.opacity} />
              <Stop offset={1} stopColor={glow.color} stopOpacity={0} />
            </RadialGradient>
          )
        })}
      </Defs>
      {glows.map((glow, index) => (
        <Circle
          key={index}
          cx={glow.x + glow.size / 2}
          cy={glow.y + glow.size / 2}
          r={glow.size / 2 + glow.blur}
          fill={`url(#glow-${index})`}
        />
      ))}
    </Svg>
  )
}
