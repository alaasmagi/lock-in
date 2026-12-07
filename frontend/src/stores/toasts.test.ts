import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useToastsStore } from './toasts'

describe('toasts store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => vi.useRealTimers())

  it('shows a toast and dismisses it after 5 s', () => {
    const toasts = useToastsStore()

    toasts.push({ title: 'Saved' })
    expect(toasts.items).toMatchObject([{ title: 'Saved', tone: 'info' }])

    vi.advanceTimersByTime(5_000)
    expect(toasts.items).toEqual([])
  })

  it('replaces a toast with the same key instead of stacking', () => {
    const toasts = useToastsStore()

    toasts.push({ key: 'sync', title: 'First' })
    vi.advanceTimersByTime(4_000)
    toasts.push({ key: 'sync', title: 'Second' })
    toasts.push({ title: 'Other' })

    expect(toasts.items.map((toast) => toast.title)).toEqual(['Second', 'Other'])
    vi.advanceTimersByTime(4_000)
    expect(toasts.items.map((toast) => toast.title)).toEqual(['Second', 'Other'])
  })

  it('dismiss removes the toast at once', () => {
    const toasts = useToastsStore()
    const id = toasts.push({ title: 'Saved' })

    toasts.dismiss(id)

    expect(toasts.items).toEqual([])
  })
})
