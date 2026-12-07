import * as Sentry from '@sentry/react-native'
import { stripQuery } from './monitoring'

jest.mock('@sentry/react-native', () => ({ init: jest.fn(), captureException: jest.fn() }))

type Options = Parameters<typeof Sentry.init>[0]

function loadMonitoring(dsn: string | undefined) {
  jest.resetModules()
  jest.doMock('./config', () => ({ config: { glitchtipDsn: dsn ?? '' } }))
  const sentry = jest.requireMock<typeof Sentry>('@sentry/react-native')
  jest.mocked(sentry.init).mockClear()
  return { monitoring: jest.requireActual<typeof import('./monitoring')>('./monitoring'), sentry }
}

describe('monitoring', () => {
  it('stays off without a DSN', () => {
    const { monitoring, sentry } = loadMonitoring(undefined)

    monitoring.initMonitoring()

    expect(sentry.init).not.toHaveBeenCalled()
  })

  it('sends to GlitchTip without personal data or query strings', () => {
    const { monitoring, sentry } = loadMonitoring('https://key@glitchtip.test/1')

    monitoring.initMonitoring()

    const options = jest.mocked(sentry.init).mock.calls[0]![0] as Options
    expect(options).toMatchObject({ dsn: 'https://key@glitchtip.test/1', sendDefaultPii: false })
    expect(
      options.beforeBreadcrumb!({ category: 'fetch', data: { url: 'https://api.test/hubs/board?access_token=secret' } }),
    ).toEqual({ category: 'fetch', data: { url: 'https://api.test/hubs/board' } })
    expect(options.beforeBreadcrumb!({ category: 'console', message: 'hi' })).toEqual({ category: 'console', message: 'hi' })
  })

  it('reports handled errors', () => {
    const { monitoring, sentry } = loadMonitoring('https://key@glitchtip.test/1')
    const error = new Error('boom')

    monitoring.reportError(error)

    expect(sentry.captureException).toHaveBeenCalledWith(error)
  })
})

describe('stripQuery', () => {
  it('drops the query string and leaves non-strings alone', () => {
    expect(stripQuery('https://api.test/a?b=c')).toBe('https://api.test/a')
    expect(stripQuery(undefined)).toBeUndefined()
  })
})
