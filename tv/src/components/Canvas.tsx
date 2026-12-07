import type { ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { color } from '../theme/tokens'
import { tvLayout } from '../theme/tvScale'

/** Lays the screen out at the frames' 1920x1080 and scales it to the TV, so every size is the Figma value. */
export function Canvas({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const scale = Math.min(width / tvLayout.screenWidth, height / tvLayout.screenHeight)

  return (
    <View style={styles.screen}>
      <View style={[styles.canvas, { transform: [{ scale }] }]}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: color.bgCanvas },
  canvas: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: tvLayout.screenWidth,
    height: tvLayout.screenHeight,
    transformOrigin: 'top left',
  },
})
