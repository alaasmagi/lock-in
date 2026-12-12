import { StyleSheet, Text, View } from 'react-native'
import { border, color, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { Icon, type IconName } from './Icon'

// The spec's key mapping (Section 7) with left for music and up/down for stations: decisions 1 and 5 in docs/tv-app-decisions.md.
// Arrows are icons, since the text arrows sit off-centre in the key.
const HINTS: { id: string; key: string | IconName[]; label: string }[] = [
  { id: 'select', key: 'OK', label: 'Start / pause' },
  { id: 'right', key: ['arrow-right'], label: 'Skip' },
  { id: 'up-down', key: ['arrow-up', 'arrow-down'], label: 'Station' },
  { id: 'left', key: ['arrow-left'], label: 'Music' },
]

export function KeyHints() {
  return (
    <View style={styles.hints}>
      {HINTS.map((hint) => (
        <View key={hint.id} style={styles.hint}>
          <View style={styles.key}>
            {typeof hint.key === 'string' ? (
              <Text style={styles.keyText}>{hint.key}</Text>
            ) : (
              hint.key.map((name) => <Icon key={name} name={name} size={tvLayout.keyIcon} color={color.textPrimary} />)
            )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    paddingHorizontal: tvLayout.keyPaddingX,
    borderRadius: radius.sm,
    borderWidth: border.thin,
    borderColor: color.borderStrong,
    backgroundColor: color.bgRaised,
  },
  keyText: { ...tvText.key, color: color.textPrimary },
  label: { ...tvText.hint, color: color.textMuted },
})
