import { StyleSheet, Text, View } from 'react-native'
import { border, color, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { Icon, type IconName } from './Icon'

const TONES = {
  warning: { background: color.statusWarningSubtle, border: color.statusWarningBorder, text: color.statusWarningText },
  accent: { background: color.accentSubtle, border: color.accentBorder, text: color.accentText },
  success: { background: color.statusSuccessSubtle, border: color.statusSuccessBorder, text: color.statusSuccessText },
} as const

export type ChipTone = keyof typeof TONES

/** The pill of TV / 05 (Paused), 06 (Press OK to start focus) and 07 (Connection lost). */
export function Chip({ label, tone, icon }: { label: string; tone: ChipTone; icon?: IconName }) {
  const colors = TONES[tone]
  return (
    <View style={[styles.chip, { backgroundColor: colors.background, borderColor: colors.border }]}>
      {icon && <Icon name={icon} size={tvLayout.chipIcon} color={colors.text} />}
      <Text style={[tvText.chip, { color: colors.text }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[3],
    paddingHorizontal: tvLayout.chipPaddingX,
    borderWidth: border.thin,
    borderRadius: radius.full,
  },
})
