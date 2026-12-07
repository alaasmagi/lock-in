import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/vue'
import { createApp } from 'vue'
import { config } from './config'
import { initMonitoring, reportError } from './monitoring'

vi.mock('@sentry/vue', () => ({ init: vi.fn(), captureException: vi.fn() }))

describe('monitoring', () => {
  beforeEach(() => vi.clearAllMocks())

  it('stays off without a DSN', () => {
    config.glitchtipDsn = ''

    initMonitoring(createApp({}))

    expect(Sentry.init).not.toHaveBeenCalled()
  })

  it('initializes with the DSN and collects no headers, query strings or user data', () => {
    config.glitchtipDsn = 'https://key@glitchtip.example.com/1'
    const app = createApp({})

    initMonitoring(app)

    expect(Sentry.init).toHaveBeenCalledWith({
      app,
      dsn: 'https://key@glitchtip.example.com/1',
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    })
  })

  it('reportError captures the error', () => {
    const error = new Error('boom')

    reportError(error)

    expect(Sentry.captureException).toHaveBeenCalledWith(error)
  })
})
