import { ref } from 'vue'
import { defineStore } from 'pinia'
import { sendTimerCommand, setActiveTodo as apiSetActiveTodo, type TimerCommand } from '../api/board'
import type { TimerDto } from '../types/api'

export const useTimerStore = defineStore('timer', () => {
  const timer = ref<TimerDto | null>(null)

  function apply(dto: TimerDto): void {
    timer.value = dto
  }

  async function command(name: TimerCommand): Promise<void> {
    if (!timer.value) return
    apply(await sendTimerCommand(name, timer.value.concurrencyToken))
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
    apply(await apiSetActiveTodo(todoId, timer.value.concurrencyToken))
  }

  return { timer, apply, command, toggle, setActiveTodo }
})
