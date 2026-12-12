import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View, useTVEventHandler } from 'react-native'
import type { TimerDto } from '../api/types'
import { loadBoard, resetBoard, type Board } from '../board/boardStore'
import {
  BREAK_NOTE,
  cycleSegments,
  formatTime,
  isBreak,
  phaseLabel,
  sessionText,
  startPrompt,
  taskEyebrow,
  timerDetail,
  tone,
  trackDetail,
  trackTitle,
} from '../board/boardText'
import { activeTask, currentSource, heroTask, nextTasks } from '../board/boardView'
import { handleRemoteKey } from '../board/remote'
import { Canvas } from '../components/Canvas'
import { Chip } from '../components/Chip'
import { Glows, type Glow } from '../components/Glows'
import { Icon } from '../components/Icon'
import { KeyHints } from '../components/KeyHints'
import { NowPlaying } from '../components/NowPlaying'
import { RingTimer } from '../components/RingTimer'
import { Skeleton, SkeletonLine } from '../components/Skeleton'
import { TopBar } from '../components/TopBar'
import { useBoard } from '../hooks/useBoard'
import { useAppActive } from '../hooks/useAppActive'
import { useAudioSync } from '../hooks/useAudioSync'
import { useNow } from '../hooks/useNow'
import { startRealtime, stopRealtime } from '../realtime/connection'
import { reportError } from '../monitoring'
import { withAlpha } from '../theme/alpha'
import { border, color, palette, radius, space } from '../theme/tokens'
import { tvLayout, tvText } from '../theme/tvScale'
import { timerView } from '../utils/timerView'

/** Ring, label and bar colours per tone: focus accent, break success, paused muted with a warning label. */
const KEY_UP = 1

const TONE_COLORS = {
  focus: { ring: color.accentSolid, label: color.accentSolid, glow: color.accentSolid },
  break: { ring: color.statusSuccessSolid, label: color.statusSuccessSolid, glow: color.statusSuccessSolid },
  paused: { ring: color.textMuted, label: color.statusWarningText, glow: color.statusWarningSolid },
} as const

function glowsFor(timer: TimerDto | null): Glow[] {
  if (!timer) return []
  const colors = TONE_COLORS[tone(timer)]
  return [
    { ...tvLayout.glows.boardPhase, color: colors.glow, opacity: timer.status === 'Running' ? 0.22 : 0.12 },
    { ...tvLayout.glows.boardJade, color: palette.jade400, opacity: 0.08 },
  ]
}

// The ticking clock and readout render on their own, so the rest of the board does not re-render every 250 ms.
function Clock() {
  return <Text style={styles.clock}>{formatTime(useNow())}</Text>
}

function Readout({ timer, board }: { timer: TimerDto; board: Board }) {
  const now = useNow()
  const colors = TONE_COLORS[tone(timer)]
  const view = timerView(timer, now + board.offsetMs)
  const prompt = startPrompt(timer)

  return (
    <RingTimer progress={view.progress} arcColor={timer.status === 'Idle' ? null : colors.ring}>
      <Text style={[styles.phaseLabel, { color: colors.label }]}>{phaseLabel(timer).toUpperCase()}</Text>
      <Text style={[styles.time, timer.status !== 'Running' && styles.timeDimmed]}>{view.display}</Text>
      <Text style={styles.detail}>{timerDetail(timer, board.offsetMs, board.connection)}</Text>
      {prompt && <Chip label={prompt} tone={isBreak(timer.phase) ? 'success' : 'accent'} />}
    </RingTimer>
  )
}

function SessionPanel({ timer, board }: { timer: TimerDto; board: Board }) {
  const colors = TONE_COLORS[tone(timer)]
  const hero = heroTask(board)
  const upNext = nextTasks(board)
  const source = currentSource(board)
  const player = board.player!
  const segmentColor = { done: colors.ring, current: withAlpha(colors.ring, 0.45), todo: withAlpha(color.textPrimary, 0.12) }

  return (
    <View style={styles.panel}>
      <Text style={styles.eyebrow}>{taskEyebrow(timer, activeTask(board) !== null).toUpperCase()}</Text>
      <Text style={styles.taskTitle} numberOfLines={3}>{hero?.title ?? 'No tasks yet'}</Text>
      {!hero && <Text style={styles.note}>Add one on your phone or computer</Text>}
      {hero && isBreak(timer.phase) && <Text style={styles.note}>{BREAK_NOTE}</Text>}
      <View style={styles.sessions}>
        {cycleSegments(timer).map((segment, index) => (
          <View key={index} style={[styles.sessionBar, { backgroundColor: segmentColor[segment] }]} />
        ))}
        <Text style={styles.sessionText}>{sessionText(timer)}</Text>
      </View>
      <View style={styles.divider} />
      {upNext.length > 0 && <Text style={styles.eyebrow}>UP NEXT</Text>}
      {upNext.map((todo) => (
        <View key={todo.id} style={styles.nextRow}>
          <Icon name="circle" size={tvLayout.taskIcon} color={color.textMuted} />
          <Text style={styles.nextTitle} numberOfLines={1}>{todo.title}</Text>
        </View>
      ))}
      <NowPlaying
        title={trackTitle(source?.title ?? null)}
        detail={trackDetail(player, source !== null)}
        playing={player.isPlaying}
        showEqualizer={source !== null}
        accent={isBreak(timer.phase) ? color.statusSuccessSolid : color.accentSolid}
      />
    </View>
  )
}

// Decision e: until GET /api/v1/state has loaded, the ring and the session panel with Skeletons in place of the data.
function BoardSkeleton() {
  const stub = tvLayout.skeleton
  return (
    <>
      <RingTimer progress={0} arcColor={null}>
        <SkeletonLine text={styles.phaseLabel} width={stub.phaseLabel} />
        <SkeletonLine text={styles.time} width={stub.time} />
        <SkeletonLine text={styles.detail} width={stub.detail} />
      </RingTimer>
      <View style={styles.panelArea} accessible accessibilityLabel="Loading your board" accessibilityState={{ busy: true }}>
        <View style={styles.panel}>
          <SkeletonLine text={styles.eyebrow} width={stub.eyebrow} />
          <SkeletonLine text={styles.taskTitle} width={stub.task} />
          <View style={styles.sessions}>
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} width={tvLayout.sessionBar.width} height={tvLayout.sessionBar.height} />
            ))}
            <SkeletonLine text={styles.sessionText} width={stub.session} />
          </View>
          <View style={styles.divider} />
          <SkeletonLine text={styles.eyebrow} width={stub.eyebrow} />
          <SkeletonLine text={styles.nextTitle} width={stub.upNext} />
          <Skeleton width="100%" height={tvLayout.nowPlaying.height} radius={radius.xl} />
        </View>
      </View>
    </>
  )
}

export function BoardScreen() {
  const board = useBoard()
  const timer = board.loaded ? board.timer : null

  useEffect(() => {
    startRealtime().catch(reportError)
    return () => {
      void stopRealtime()
      resetBoard()
    }
  }, [])

  // Events may have been missed in the background, so coming back reloads the whole state.
  const appActive = useAppActive(() => void loadBoard().catch(reportError))
  useAudioSync(board, appActive)

  // Android sends every press twice, on key down (0) and key up (1); acting on key up runs it once.
  // The typings declare eventKeyAction as a string, but Android sends a number.
  useTVEventHandler((event) => {
    if (Number(event.eventKeyAction) === KEY_UP) void handleRemoteKey(event.eventType)
  })

  return (
    <Canvas>
      <Glows glows={glowsFor(timer)} />
      <TopBar>
        {board.connection === 'reconnecting' && <Chip label="Connection lost · reconnecting" tone="warning" icon="wifi-off" />}
        {timer?.status === 'Paused' && <Chip label="Paused" tone="warning" />}
        <Clock />
      </TopBar>
      {timer && (
        <>
          <Readout timer={timer} board={board} />
          <View style={styles.panelArea}>
            <SessionPanel timer={timer} board={board} />
          </View>
          <KeyHints />
        </>
      )}
      {!timer && <BoardSkeleton />}
      {/* Android TV delivers remote keys only while a view has focus. */}
      <Pressable hasTVPreferredFocus style={styles.focusAnchor} />
    </Canvas>
  )
}

const styles = StyleSheet.create({
  clock: { ...tvText.title, color: color.textSecondary },
  phaseLabel: { ...tvText.phaseLabel, marginBottom: space[2] },
  time: { ...tvText.timer, color: color.textPrimary, fontVariant: ['tabular-nums'] },
  timeDimmed: { color: color.textSecondary },
  detail: { ...tvText.body, color: color.textSecondary, marginTop: space[2], marginBottom: space[2] },
  // The panel is centred on the ring's middle (y 580), as in every board frame.
  panelArea: {
    position: 'absolute',
    left: tvLayout.panel.left,
    width: tvLayout.panel.width,
    top: tvLayout.ring.top,
    height: tvLayout.ring.box,
    justifyContent: 'center',
  },
  panel: { gap: tvLayout.panel.gap },
  eyebrow: { ...tvText.eyebrow, color: color.textMuted },
  taskTitle: { ...tvText.taskTitle, color: color.textPrimary },
  note: { ...tvText.note, color: color.textSecondary },
  sessions: { flexDirection: 'row', alignItems: 'center', gap: space['2_5'] },
  sessionBar: { width: tvLayout.sessionBar.width, height: tvLayout.sessionBar.height, borderRadius: radius.full },
  sessionText: { ...tvText.session, color: color.textSecondary },
  divider: { height: border.thin, backgroundColor: color.borderDefault },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  nextTitle: { ...tvText.body, color: color.textSecondary, flex: 1 },
  focusAnchor: { position: 'absolute', width: 1, height: 1, opacity: 0 },
})
