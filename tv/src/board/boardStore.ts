import { getState } from '../api/board'
import { onConcurrencyConflict } from '../api/client'
import type { MusicSourceDto, PlayerDto, TimerDto, TodoDto } from '../api/types'
import { reportError } from '../monitoring'
import { computeClockOffset } from '../utils/clock'

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting'

export interface Board {
  loaded: boolean
  timer: TimerDto | null
  player: PlayerDto | null
  todos: TodoDto[]
  sources: MusicSourceDto[]
  /** Server clock minus this device's clock. */
  offsetMs: number
  connection: ConnectionStatus
}

const initialBoard: Board = {
  loaded: false,
  timer: null,
  player: null,
  todos: [],
  sources: [],
  offsetMs: 0,
  connection: 'idle',
}

/** The one board the TV shows; an immutable snapshot replaced on every change (useSyncExternalStore). */
let board = initialBoard
const listeners = new Set<() => void>()
// True once the hub's GetServerTime has been measured; the state response is only a fallback until then.
let clockMeasured = false
// Collapses reloads that arrive together (reconnect + 412) into one request.
let pending: Promise<void> | null = null

export const getBoard = (): Board => board

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function update(patch: Partial<Board>): void {
  board = { ...board, ...patch }
  listeners.forEach((listener) => listener())
}

export const applyTimer = (timer: TimerDto) => update({ timer })
export const applyPlayer = (player: PlayerDto) => update({ player })
export const applyTodos = (todos: TodoDto[]) => update({ todos })
export const applySources = (sources: MusicSourceDto[]) => update({ sources })
export const setConnection = (connection: ConnectionStatus) => update({ connection })

export function measureClock(serverTimeMs: number, sentAtMs: number, receivedAtMs: number): void {
  clockMeasured = true
  update({ offsetMs: computeClockOffset(serverTimeMs, sentAtMs, receivedAtMs) })
}

export function serverNow(): number {
  return Date.now() + board.offsetMs
}

/** Loads GET /api/v1/state: on start, after a reconnect and after a 412. */
export function loadBoard(): Promise<void> {
  if (pending) return pending
  pending = (async () => {
    try {
      const sentAt = Date.now()
      const state = await getState()
      const offsetMs = clockMeasured
        ? board.offsetMs
        : computeClockOffset(Date.parse(state.serverTime), sentAt, Date.now())
      update({
        loaded: true,
        timer: state.timer,
        player: state.player,
        todos: state.todos,
        sources: state.sources,
        offsetMs,
      })
    } finally {
      pending = null
    }
  })()
  return pending
}

/** Back to the empty board when the TV is unlinked. */
export function resetBoard(): void {
  clockMeasured = false
  board = initialBoard
  listeners.forEach((listener) => listener())
}

onConcurrencyConflict(() => void loadBoard().catch(reportError))
