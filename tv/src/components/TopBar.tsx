import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { color, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { Icon } from './Icon'

/** Logo on the left; on the board also chips and the wall clock on the right. */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <View style={styles.mark}>
        <Icon name="lock" size={tvLayout.markIcon} color={color.textOnAccent} />
      </View>
      <Text style={styles.wordmark}>LockIn</Text>
      <View style={styles.spacer} />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: tvLayout.pagePaddingX,
    right: tvLayout.pagePaddingX,
    top: tvLayout.pagePaddingTop,
    height: tvLayout.markSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  mark: {
    width: tvLayout.markSize,
    height: tvLayout.markSize,
    borderRadius: radius.md,
    backgroundColor: color.accentSolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { ...tvText.title, color: color.textPrimary },
  spacer: { flex: 1 },
})
