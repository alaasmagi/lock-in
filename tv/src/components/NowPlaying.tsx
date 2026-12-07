import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { withAlpha } from '../theme/alpha'
import { border, color, duration, palette, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { Icon } from './Icon'

const { art, artIcon } = tvLayout.nowPlaying
const eq = tvLayout.equalizer

/** Five bars that bounce while the stream plays; flat dots when paused (TV / 05). */
function Equalizer({ playing, barColor }: { playing: boolean; barColor: string }) {
  const scales = useRef(eq.barHeights.map(() => new Animated.Value(1))).current

  useEffect(() => {
    if (!playing) return
    const loops = scales.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, { toValue: 0.35, duration: duration.slow + index * 60, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(value, { toValue: 1, duration: duration.slow + index * 60, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ),
    )
    loops.forEach((loop) => loop.start())
    return () => loops.forEach((loop) => loop.stop())
  }, [playing, scales])

  return (
    <View style={styles.equalizer} testID={playing ? 'equalizer-playing' : 'equalizer-paused'}>
      {eq.barHeights.map((height, index) => (
        <Animated.View
          key={index}
          style={[
            styles.bar,
            { backgroundColor: barColor, height: playing ? height : eq.dot },
            playing && { transform: [{ scaleY: scales[index]! }] },
          ]}
        />
      ))}
    </View>
  )
}

export function NowPlaying({ title, detail, playing, showEqualizer, accent }: {
  title: string
  detail: string
  playing: boolean
  showEqualizer: boolean
  /** Equalizer colour: the phase colour (cyan in focus, green on a break). */
  accent: string
}) {
  return (
    <View style={styles.card}>
      <View style={styles.art}>
        <Svg width={art} height={art} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="art" x1="0" y1="0" x2="1" y2="1">
              <Stop offset={0} stopColor={color.accentSolid} />
              <Stop offset={1} stopColor={palette.violet700} />
            </LinearGradient>
          </Defs>
          <Rect width={art} height={art} rx={radius.lg} fill="url(#art)" />
        </Svg>
        <Icon name="radio" size={artIcon} color={color.textOnAccent} />
      </View>
      <View style={styles.track}>
        <Text style={styles.eyebrow}>NOW PLAYING</Text>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.detail} numberOfLines={1}>{detail}</Text>
      </View>
      {showEqualizer && <Equalizer playing={playing} barColor={playing ? accent : color.textMuted} />}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    height: tvLayout.nowPlaying.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    padding: space[6],
    borderRadius: radius.xl,
    borderWidth: border.thin,
    borderColor: color.borderDefault,
    backgroundColor: withAlpha(color.bgSurface, 0.85),
  },
  art: { width: art, height: art, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, gap: space[1] },
  eyebrow: { ...tvText.trackEyebrow, color: color.textMuted },
  title: { ...tvText.trackTitle, color: color.textPrimary },
  detail: { ...tvText.hint, color: color.textSecondary },
  equalizer: { width: eq.width, height: eq.height, flexDirection: 'row', alignItems: 'flex-end', gap: space['1_5'] },
  bar: { width: eq.bar, borderRadius: radius.full, transformOrigin: 'bottom' },
})
