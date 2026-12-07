import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { withAlpha } from '../theme/alpha'
import { color } from '../theme/tokens'
import { tvLayout } from '../theme/tvScale'

const { box, diameter, stroke, glowStroke, knobRadius, knobStroke } = tvLayout.ring
const CENTER = box / 2
const RADIUS = (diameter - stroke) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * TV ring: track, elapsed arc clockwise from 12 o'clock and a knob at its end.
 * arcColor null draws the track only (TV / 06 idle). The frames' 24 px blur glow is approximated
 * with a wider translucent stroke, since SVG blur filters do not render reliably on Android.
 */
export function RingTimer({ progress, arcColor, children }: { progress: number; arcColor: string | null; children: ReactNode }) {
  const angle = -Math.PI / 2 + progress * 2 * Math.PI
  const arc = { strokeDasharray: `${CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: CIRCUMFERENCE * (1 - progress) }

  return (
    <View style={styles.ring}>
      <Svg width={box} height={box} style={StyleSheet.absoluteFill}>
        <Circle cx={CENTER} cy={CENTER} r={RADIUS} stroke={withAlpha(color.textPrimary, 0.08)} strokeWidth={stroke} fill="none" />
        {arcColor && (
          <>
            <Circle cx={CENTER} cy={CENTER} r={RADIUS} stroke={withAlpha(arcColor, 0.2)} strokeWidth={glowStroke}
              fill="none" {...arc} transform={`rotate(-90 ${CENTER} ${CENTER})`} />
            <Circle cx={CENTER} cy={CENTER} r={RADIUS} stroke={arcColor} strokeWidth={stroke}
              fill="none" {...arc} transform={`rotate(-90 ${CENTER} ${CENTER})`} />
            <Circle cx={CENTER + RADIUS * Math.cos(angle)} cy={CENTER + RADIUS * Math.sin(angle)} r={knobRadius}
              fill={color.textPrimary} stroke={arcColor} strokeWidth={knobStroke} />
          </>
        )}
      </Svg>
      <View style={styles.readout}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    left: tvLayout.ring.left,
    top: tvLayout.ring.top,
    width: box,
    height: box,
  },
  readout: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
})
