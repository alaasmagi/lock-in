import { StyleSheet, Text, View } from 'react-native'
import { border, color, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'

// The spec's key mapping (Section 7) with left for music; the frames' "Back = Music" is decision 1 in docs/tv-app-decisions.md.
const HINTS = [
  { key: 'OK', label: 'Start / pause' },
  { key: '→', label: 'Skip' },
  { key: '↑ ↓', label: 'Volume' },
  { key: '←', label: 'Music' },
] as const

export function KeyHints() {
  return (
    <View style={styles.hints}>
      {HINTS.map((hint) => (
        <View key={hint.key} style={styles.hint}>
          <View style={styles.key}>
            <Text style={styles.keyText}>{hint.key}</Text>
          </View>
          <Text style={styles.label}>{hint.label}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  hints: {
    position: 'absolute',
    left: tvLayout.pagePaddingX,
    top: tvLayout.hintsTop,
    flexDirection: 'row',
    gap: space[8],
  },
  hint: { flexDirection: 'row', alignItems: 'center', gap: space['2_5'] },
  key: {
    height: tvLayout.keyHeight,
    justifyContent: 'center',
    paddingHorizontal: tvLayout.keyPaddingX,
    borderRadius: radius.sm,
    borderWidth: border.thin,
    borderColor: color.borderStrong,
    backgroundColor: color.bgRaised,
  },
  keyText: { ...tvText.key, color: color.textPrimary },
  label: { ...tvText.hint, color: color.textMuted },
})
