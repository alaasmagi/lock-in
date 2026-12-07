import type { HubConnection } from '@microsoft/signalr'
import type { MusicSourceDto, PlayerDto, TimerDto, TodoDto } from '../api/types'
import { validToken } from '../auth/session'
import {
  applyPlayer,
  applySources,
  applyTimer,
  applyTodos,
  loadBoard,
  measureClock,
  setConnection,
} from '../board/boardStore'
import { reportError } from '../monitoring'
import { createBoardConnection, nextRetryDelay } from './boardHub'

let connection: HubConnection | null = null
let retryTimer: ReturnType<typeof setTimeout> | null = null
let startAttempts = 0

async function accessToken(): Promise<string> {
  const token = await validToken()
  if (!token) throw new Error('The TV is not linked.')
  return token
}

async function syncClock(hub: HubConnection): Promise<void> {
  const sentAt = Date.now()
  const serverTime = await hub.invoke<string>('GetServerTime')
  measureClock(Date.parse(serverTime), sentAt, Date.now())
}

// Events missed while offline are not replayed, so every (re)connect reloads the whole state.
async function onConnected(hub: HubConnection): Promise<void> {
  setConnection('connected')
  startAttempts = 0
  try {
    await syncClock(hub)
    await loadBoard()
  } catch (error) {
    reportError(error)
  }
}

function register(hub: HubConnection): void {
  hub.on('TimerChanged', (dto: TimerDto) => applyTimer(dto))
  hub.on('PlayerChanged', (dto: PlayerDto) => applyPlayer(dto))
  hub.on('TodosChanged', (list: TodoDto[]) => applyTodos(list))
  hub.on('SourcesChanged', (list: MusicSourceDto[]) => applySources(list))
  // SettingsChanged is not handled: the TV shows no settings, and a settings change also sends TimerChanged.
  hub.onreconnecting(() => setConnection('reconnecting'))
  hub.onreconnected(() => onConnected(hub))
  // Automatic reconnect never gives up, so a close here means the hub was stopped on purpose.
  hub.onclose(() => setConnection('idle'))
}

// The automatic reconnect only covers a dropped connection, so the first start retries on its own.
async function connect(hub: HubConnection): Promise<void> {
  try {
    await hub.start()
  } catch {
    if (connection !== hub) return
    setConnection('reconnecting')
    retryTimer = setTimeout(() => void connect(hub), nextRetryDelay({ previousRetryCount: startAttempts++ }))
    return
  }
  await onConnected(hub)
}

export async function startRealtime(): Promise<void> {
  if (connection) return
  setConnection('connecting')
  connection = createBoardConnection(accessToken)
  register(connection)
  await connect(connection)
}

export async function stopRealtime(): Promise<void> {
  if (retryTimer) clearTimeout(retryTimer)
  retryTimer = null
  startAttempts = 0
  const hub = connection
  connection = null
  setConnection('idle')
  await hub?.stop()
}
