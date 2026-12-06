import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getState } from '../api/board'
import { onConcurrencyConflict } from '../api/client'
import { useClockStore } from './clock'
import { usePlayerStore } from './player'
import { useSettingsStore } from './settings'
import { useSourcesStore } from './sources'
import { useTasksStore } from './tasks'
import { useTimerStore } from './timer'

/** Loads GET /api/v1/state into the domain stores: on start, after a reconnect and after a 412. */
export const useBoardStore = defineStore('board', () => {
  const loaded = ref(false)
  const loading = ref(false)

  const clock = useClockStore()
  const timer = useTimerStore()
  const player = usePlayerStore()
  const settings = useSettingsStore()
  const sources = useSourcesStore()
  const tasks = useTasksStore()

  // Collapses reloads that arrive together (reconnect + 412) into one request.
  let pending: Promise<void> | null = null

  function load(): Promise<void> {
    if (pending) return pending
    loading.value = true
    pending = (async () => {
      try {
        const sentAt = Date.now()
        const state = await getState()
        clock.estimate(Date.parse(state.serverTime), sentAt, Date.now())
        timer.apply(state.timer)
        player.apply(state.player)
        settings.apply(state.settings)
        sources.apply(state.sources)
        await tasks.applyOpen(state.todos)
        loaded.value = true
      } finally {
        loading.value = false
        pending = null
      }
    })()
    return pending
  }

  onConcurrencyConflict(() => void load())

  return { loaded, loading, load }
})
