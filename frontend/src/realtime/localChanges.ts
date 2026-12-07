import type { PlayerDto, SettingsDto, TimerDto, TodoDto } from '../types/api'

export type ChangeArea = 'timer' | 'player' | 'todos' | 'settings'

const inFlight: Record<ChangeArea, number> = { timer: 0, player: 0, todos: 0, settings: 0 }

/** Marks a command of this tab as running, so the hub event it causes is not shown as another device's change. */
export async function trackLocal<T>(area: ChangeArea, run: () => Promise<T>): Promise<T> {
  inFlight[area]++
  try {
    return await run()
  } finally {
    inFlight[area]--
  }
}

export function hasLocalChange(area: ChangeArea): boolean {
  return inFlight[area] > 0
}

type Versioned = TimerDto | PlayerDto | SettingsDto

/**
 * True when a hub event changes state that this tab neither caused nor already shows.
 * A timer phase that just ran out is the server's expiry, not another device.
 */
export function isRemoteChange(area: ChangeArea, current: Versioned | null, next: Versioned, serverNowMs: number): boolean {
  if (!current || hasLocalChange(area) || current.concurrencyToken === next.concurrencyToken) return false
  if (area === 'timer') {
    const timer = current as TimerDto
    const expired = timer.status === 'Running' && Date.parse(timer.endsAt ?? '') <= serverNowMs + 1000
    return !expired
  }
  return true
}

export function isRemoteTodosChange(current: TodoDto[], next: TodoDto[]): boolean {
  if (hasLocalChange('todos')) return false
  return (
    current.length !== next.length ||
    current.some((todo, index) => todo.id !== next[index]?.id || todo.concurrencyToken !== next[index]?.concurrencyToken)
  )
}
