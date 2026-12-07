import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Tone } from '../components/ds/tone'

export interface ToastItem {
  id: number
  title: string
  description?: string
  tone: Tone
  /** A toast with the same key replaces the shown one instead of stacking. */
  key?: string
}

export type ToastInput = Omit<ToastItem, 'id' | 'tone'> & { tone?: Tone }

const AUTO_DISMISS_MS = 5000

export const useToastsStore = defineStore('toasts', () => {
  const items = ref<ToastItem[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function dismiss(id: number): void {
    clearTimeout(timers.get(id))
    timers.delete(id)
    items.value = items.value.filter((toast) => toast.id !== id)
  }

  function push(input: ToastInput): number {
    const replaced = input.key ? items.value.find((toast) => toast.key === input.key) : undefined
    if (replaced) dismiss(replaced.id)
    const id = nextId++
    items.value = [...items.value, { tone: 'info', ...input, id }]
    timers.set(id, setTimeout(() => dismiss(id), AUTO_DISMISS_MS))
    return id
  }

  return { items, push, dismiss }
})
