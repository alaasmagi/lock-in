import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type DimensionValue, type TextStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { color, radius as radii } from '../theme/tokens'

/** Design-system Skeleton for the TV: a loading stub with the highlight band sliding across, static under reduced motion. */
export function Skeleton({ width, height, radius = radii.full }: { width: DimensionValue; height: number; radius?: number }) {
  const [bandWidth, setBandWidth] = useState(0)
  const shift = useRef(new Animated.Value(0)).current

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined
    let disposed = false
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || disposed) return
      // Same 1.5 s shimmer and --motion-easing-standard curve as the design-system CSS.
      loop = Animated.loop(
        Animated.timing(shift, { toValue: 1, duration: 1_500, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true }),
      )
      loop.start()
    })
    return () => {
      disposed = true
      loop?.stop()
    }
  }, [shift])

  const translateX = shift.interpolate({ inputRange: [0, 1], outputRange: [-bandWidth, bandWidth] })

  return (
    <View
      testID="skeleton"
      style={[styles.base, { width, height, borderRadius: radius }]}
      onLayout={(event) => setBandWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="shimmer" x1="0" y1="0" x2="1" y2="0">
              <Stop offset={0} stopColor={color.skeletonHighlight} stopOpacity={0} />
              <Stop offset={0.5} stopColor={color.skeletonHighlight} />
              <Stop offset={1} stopColor={color.skeletonHighlight} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#shimmer)" />
        </Svg>
      </Animated.View>
    </View>
  )
}

/** A stub in place of one line of text: the line's height, with the design system's 12-on-16 stub proportion. */
export function SkeletonLine({ text, width }: { text: TextStyle; width: DimensionValue }) {
  return (
    <View style={[styles.line, { height: text.lineHeight, marginTop: text.marginTop, marginBottom: text.marginBottom }]}>
      <Skeleton width={width} height={Math.round((text.fontSize ?? 0) * 0.75)} />
    </View>
  )
}

const styles = StyleSheet.create({
  line: { justifyContent: 'center' },
  base: { overflow: 'hidden', backgroundColor: color.skeletonBase },
})
