import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { linkDevice, OAuthError, type DeviceCode } from '../auth/deviceAuth'
import { saveTokens } from '../auth/session'
import { Canvas } from '../components/Canvas'
import { Glows } from '../components/Glows'
import { Icon } from '../components/Icon'
import { Skeleton, SkeletonLine } from '../components/Skeleton'
import { TopBar } from '../components/TopBar'
import { config } from '../config'
import { useNow } from '../hooks/useNow'
import { reportError } from '../monitoring'
import { withAlpha } from '../theme/alpha'
import { border, color, palette, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { codeGroups, linkStatus } from '../utils/linkText'

const RETRY_MS = 10_000
// Boxes with Skeletons until Keycloak returns the first code (XXXX-XXXX).
const EMPTY_GROUPS = [Array<string>(4).fill(''), Array<string>(4).fill('')]

const STEPS = [
  { title: 'Scan the QR code with your phone', hint: `or open ${config.webLinkUrl} on any device` },
  { title: 'Sign in and check the code', hint: 'it must match the one on this screen' },
  { title: 'Done', hint: 'this TV opens your board automatically' },
] as const

const GLOWS = [
  { ...tvLayout.glows.linkAccent, color: color.accentSolid, opacity: 0.22 },
  { ...tvLayout.glows.linkJade, color: palette.jade400, opacity: 0.08 },
]

function Spinner() {
  const rotation = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1_000, easing: Easing.linear, useNativeDriver: true }))
    loop.start()
    return () => loop.stop()
  }, [rotation])
  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Icon name="loader" size={tvLayout.loader} color={color.accentText} />
    </Animated.View>
  )
}

/** TV / 01: device sign-in with a QR code and the short code; a new code replaces an expired one. */
export function LinkScreen({ onLinked }: { onLinked: () => void }) {
  const [code, setCode] = useState<{ value: DeviceCode; expiresAt: number } | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const now = useNow(1_000)

  useEffect(() => {
    const controller = new AbortController()
    let retry: ReturnType<typeof setTimeout> | undefined

    const run = () =>
      linkDevice((value) => {
        setUnreachable(false)
        setCode({ value, expiresAt: Date.now() + value.expiresInMs })
      }, controller.signal)
        .then(async (tokens) => {
          await saveTokens(tokens)
          onLinked()
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          // Being offline is expected on a TV; a Keycloak error means the client is misconfigured.
          if (error instanceof OAuthError) reportError(error)
          setUnreachable(true)
          retry = setTimeout(run, RETRY_MS)
        })

    void run()
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [onLinked])

  const status = linkStatus(code?.expiresAt ?? null, now, unreachable)
  const groups = code ? codeGroups(code.value.userCode) : EMPTY_GROUPS

  return (
    <Canvas>
      <Glows glows={GLOWS} />
      <TopBar />
      <View style={styles.instructions}>
        <Text style={styles.title}>Link this TV</Text>
        <Text style={styles.lead}>No typing on the remote. Use your phone or computer to sign in and this TV logs in by itself.</Text>
        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </View>
            <View style={styles.stepText}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepHint}>{step.hint}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.card}>
        {/* Decision f: Skeletons in the QR tile and the code boxes until Keycloak returns the first code. */}
        {code ? (
          <View style={styles.qr}>
            <QRCode value={code.value.verificationUriComplete} size={tvLayout.qr.code} color={color.bgSunken}
              backgroundColor={palette.neutral0} />
          </View>
        ) : (
          <Skeleton width={qr.box} height={qr.box} radius={qr.radius} />
        )}
        <Text style={styles.codeEyebrow}>OR ENTER THIS CODE</Text>
        <View style={styles.code} testID="user-code">
          {groups.map((group, groupIndex) => (
            <View key={groupIndex} style={styles.codeRow}>
              {groupIndex > 0 && <Text style={styles.codeDash}>–</Text>}
              <View style={styles.codeGroup}>
                {group.map((char, index) => (
                  <View key={index} style={styles.codeBox}>
                    {code ? <Text style={styles.codeChar}>{char}</Text> : <SkeletonLine text={styles.codeChar} width={tvLayout.skeleton.codeChar} />}
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
        {status && (
          <View style={styles.status}>
            <Spinner />
            <Text style={styles.statusText}>{status}</Text>
          </View>
        )}
      </View>
    </Canvas>
  )
}

const { link, qr, codeBox } = tvLayout

const styles = StyleSheet.create({
  instructions: {
    position: 'absolute',
    left: tvLayout.pagePaddingX,
    top: link.instructionsTop,
    width: link.instructionsWidth,
    gap: space[10],
  },
  title: { ...tvText.linkTitle, color: color.textPrimary },
  lead: { ...tvText.lead, color: color.textSecondary },
  step: { flexDirection: 'row', gap: space[6] },
  stepNumber: {
    width: link.step,
    height: link.step,
    borderRadius: radius.full,
    borderWidth: border.thick,
    borderColor: color.accentBorder,
    backgroundColor: color.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { ...tvText.stepNumber, color: color.accentText },
  stepText: { gap: space[1] },
  stepTitle: { ...tvText.title, color: color.textPrimary },
  stepHint: { ...tvText.stepHint, color: color.textSecondary },
  card: {
    position: 'absolute',
    left: link.card.left,
    top: link.card.top,
    width: link.card.width,
    alignItems: 'center',
    gap: space[8],
    paddingVertical: link.cardPaddingY,
    paddingHorizontal: space[16],
    borderRadius: radius.xl,
    borderWidth: border.thin,
    borderColor: color.borderDefault,
    backgroundColor: withAlpha(color.bgSurface, 0.9),
  },
  qr: {
    width: qr.box,
    height: qr.box,
    padding: qr.padding,
    borderRadius: qr.radius,
    borderWidth: qr.stroke,
    borderColor: color.borderStrong,
    backgroundColor: palette.neutral0,
  },
  codeEyebrow: { ...tvText.codeEyebrow, color: color.textMuted },
  code: { flexDirection: 'row', gap: space[3] },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  codeGroup: { flexDirection: 'row', gap: space[2] },
  codeBox: {
    width: codeBox.width,
    height: codeBox.height,
    borderRadius: radius.md,
    borderWidth: border.thin,
    borderColor: color.borderStrong,
    backgroundColor: color.bgRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeChar: { ...tvText.codeChar, color: color.textPrimary },
  codeDash: { ...tvText.codeDash, color: color.textMuted },
  status: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  statusText: { ...tvText.stepHint, color: color.textSecondary },
})
