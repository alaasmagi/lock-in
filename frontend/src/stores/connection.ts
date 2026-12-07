import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { HubConnection } from '@microsoft/signalr'
import { createBoardConnection, nextRetryDelay } from '../realtime/boardHub'
import { isRemoteChange, isRemoteTodosChange } from '../realtime/localChanges'
import type { MusicSourceDto, PlayerDto, SettingsDto, TimerDto, TodoDto } from '../types/api'
import { useAuthStore } from './auth'
import { useBoardStore } from './board'
import { useClockStore } from './clock'
import { usePlayerStore } from './player'
import { useSettingsStore } from './settings'
import { useSourcesStore } from './sources'
import { useTasksStore } from './tasks'
import { useTimerStore } from './timer'
import { useToastsStore } from './toasts'

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting'

export const useConnectionStore = defineStore('connection', () => {
  const status = ref<ConnectionStatus>('idle')
  const isOnline = computed(() => status.value === 'connected')

  const auth = useAuthStore()
  const board = useBoardStore()
  const clock = useClockStore()

  let connection: HubConnection | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let startAttempts = 0

  async function accessToken(): Promise<string> {
    const token = await auth.validToken()
    if (!token) throw new Error('The session has expired.')
    return token
  }

  async function syncClock(hub: HubConnection): Promise<void> {
    const sentAt = Date.now()
    const serverTime = await hub.invoke<string>('GetServerTime')
    clock.measure(Date.parse(serverTime), sentAt, Date.now())
  }

  async function onConnected(hub: HubConnection): Promise<void> {
    status.value = 'connected'
    startAttempts = 0
    await syncClock(hub)
    await board.load()
  }

  function register(hub: HubConnection): void {
    const timer = useTimerStore()
    const player = usePlayerStore()
    const settings = useSettingsStore()
    const sources = useSourcesStore()
    const tasks = useTasksStore()
    const toasts = useToastsStore()

    // Decision e in docs/web-client-decisions.md: SignalR does not say which device made a change.
    const notifyRemote = (remote: boolean) =>
      remote &&
      toasts.push({
        key: 'remote-change',
        tone: 'info',
        title: 'Updated from another device',
        description: 'This view now shows the latest state.',
      })

    hub.on('TimerChanged', (dto: TimerDto) => {
      notifyRemote(isRemoteChange('timer', timer.timer, dto, clock.serverNow()))
      timer.apply(dto)
    })
    hub.on('PlayerChanged', (dto: PlayerDto) => {
      notifyRemote(isRemoteChange('player', player.player, dto, clock.serverNow()))
      player.apply(dto)
    })
    hub.on('SettingsChanged', (dto: SettingsDto) => {
      notifyRemote(isRemoteChange('settings', settings.settings, dto, clock.serverNow()))
      settings.apply(dto)
    })
    hub.on('SourcesChanged', (list: MusicSourceDto[]) => sources.apply(list))
    hub.on('TodosChanged', (list: TodoDto[]) => {
      notifyRemote(isRemoteTodosChange(tasks.open, list))
      void tasks.applyOpen(list)
    })
    hub.onreconnecting(() => (status.value = 'reconnecting'))
    hub.onreconnected(() => onConnected(hub))
    // Automatic reconnect never gives up, so a close here means the hub was stopped on purpose.
    hub.onclose(() => (status.value = 'idle'))
  }

  // The automatic reconnect only covers a dropped connection, so the first start retries on its own.
  async function connect(hub: HubConnection): Promise<void> {
    try {
      await hub.start()
    } catch {
      if (connection !== hub) return
      status.value = 'reconnecting'
      retryTimer = setTimeout(() => void connect(hub), nextRetryDelay({ previousRetryCount: startAttempts++ }))
      return
    }
    await onConnected(hub)
  }

  async function start(): Promise<void> {
    if (connection) return
    status.value = 'connecting'
    connection = createBoardConnection(accessToken)
    register(connection)
    await connect(connection)
  }

  async function stop(): Promise<void> {
    if (retryTimer) clearTimeout(retryTimer)
    retryTimer = null
    const hub = connection
    connection = null
    status.value = 'idle'
    await hub?.stop()
  }

  return { status, isOnline, start, stop }
})
