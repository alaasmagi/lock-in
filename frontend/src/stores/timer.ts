import { ref } from 'vue'
import { defineStore } from 'pinia'
import { sendTimerCommand, setActiveTodo as apiSetActiveTodo, type TimerCommand } from '../api/board'
import { trackLocal } from '../realtime/localChanges'
import type { TimerDto } from '../types/api'

export const useTimerStore = defineStore('timer', () => {
  const timer = ref<TimerDto | null>(null)

  function apply(dto: TimerDto): void {
    timer.value = dto
  }

  async function command(name: TimerCommand): Promise<void> {
    if (!timer.value) return
    const token = timer.value.concurrencyToken
    apply(await trackLocal('timer', () => sendTimerCommand(name, token)))
  }

  /** Space key / main button: start when idle, pause when running, resume when paused. */
  function toggle(): Promise<void> {
    switch (timer.value?.status) {
      case 'Idle':
        return command('start')
      case 'Running':
        return command('pause')
      case 'Paused':
        return command('resume')
      default:
        return Promise.resolve()
    }
  }

  async function setActiveTodo(todoId: string | null): Promise<void> {
    if (!timer.value) return
    const token = timer.value.concurrencyToken
    apply(await trackLocal('timer', () => apiSetActiveTodo(todoId, token)))
  }

  return { timer, apply, command, toggle, setActiveTodo }
})
