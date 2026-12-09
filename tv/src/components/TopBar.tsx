import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { color, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'

// LockIn / Symbol path from the Figma brand components, in its 100x100 box.
const SYMBOL_PATH =
  'M50.0028 4.17575C55.1222 4.17592 60.0565 6.09154 63.8348 9.54587C67.6132 13.0005 69.9632 17.7445 70.4208 22.8437C70.4354 23.0071 70.4422 23.1719 70.4422 23.3359V36.416C70.4529 37.3997 70.2001 38.3986 69.6561 39.3037C68.091 41.9069 64.7115 42.7486 62.1083 41.1836C57.4335 38.3731 51.9259 37.277 46.5311 38.082C41.1364 38.8871 36.1895 41.5439 32.5389 45.5967C28.8885 49.6494 26.7612 54.8457 26.5223 60.2949C26.2835 65.7441 27.9475 71.1071 31.2293 75.4638C34.5113 79.8204 39.207 82.8997 44.5106 84.1738C49.8143 85.4478 55.3968 84.8379 60.2997 82.4472C65.2024 80.0566 69.1213 76.0345 71.3836 71.0713C73.646 66.108 74.1105 60.5119 72.6991 55.2431C71.9133 52.3092 73.6549 49.2939 76.5887 48.5078C79.5227 47.7218 82.5389 49.4626 83.325 52.3965C85.3972 60.1316 84.7138 68.3472 81.3924 75.6338C78.071 82.9203 72.3177 88.8243 65.12 92.334C57.9222 95.8435 49.7275 96.7404 41.9413 94.8701C34.1552 92.9997 27.2624 88.4787 22.4442 82.083C17.626 75.6869 15.1824 67.8136 15.5331 59.8134C15.8838 51.8133 19.0066 44.1843 24.3661 38.2343C25.9436 36.483 27.6868 34.9104 29.5624 33.5312V23.3359C29.5624 23.1719 29.5702 23.0071 29.5848 22.8437C30.0424 17.7445 32.3913 13.0005 36.1698 9.54587C39.9483 6.09143 44.8832 4.17575 50.0028 4.17575ZM50.0028 15.1758C47.6302 15.1758 45.3427 16.0641 43.5917 17.665C41.8892 19.2217 40.8154 21.3433 40.5624 23.6318V28.1396C41.9827 27.7357 43.4341 27.4221 44.9081 27.2021C49.7989 26.4723 54.7523 26.808 59.4422 28.1426V23.6318C59.1892 21.3433 58.1153 19.2217 56.4129 17.665C54.6621 16.0642 52.3751 15.1759 50.0028 15.1758Z'

/** Logo on the left; on the board also chips and the wall clock on the right. */
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <Svg width={tvLayout.markSize} height={tvLayout.markSize} viewBox="0 0 100 100">
        <Path d={SYMBOL_PATH} fill={color.accentSolid} fillRule="evenodd" clipRule="evenodd" />
      </Svg>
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
  wordmark: { ...tvText.title, color: color.textPrimary },
  spacer: { flex: 1 },
})
