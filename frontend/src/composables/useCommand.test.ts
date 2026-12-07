import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ApiError } from '../api/client'
import { reportError } from '../monitoring'
import { useToastsStore } from '../stores/toasts'
import { useCommand } from './useCommand'

vi.mock('../monitoring', () => ({ reportError: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>()
  return { ApiError: original.ApiError }
})

describe('useCommand', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('stays quiet on a stale token because the state is already reloaded', async () => {
    await useCommand()(() => Promise.reject(new ApiError(412, {})))

    expect(useToastsStore().items).toEqual([])
    expect(reportError).not.toHaveBeenCalled()
  })

  it('shows and reports other failures', async () => {
    const error = new ApiError(422, { title: 'TIMER_INVALID_TRANSITION', detail: 'The timer is not running.' })

    await useCommand()(() => Promise.reject(error))

    expect(useToastsStore().items).toMatchObject([
      { tone: 'danger', title: 'Could not save the change', description: 'The timer is not running.' },
    ])
    expect(reportError).toHaveBeenCalledWith(error)
  })

  it('uses a generic hint for network errors', async () => {
    await useCommand()(() => Promise.reject(new TypeError('Failed to fetch')))

    expect(useToastsStore().items[0]?.description).toBe('Check the connection and try again.')
  })
})
