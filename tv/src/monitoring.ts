import * as Sentry from '@sentry/react-native'
import { config } from './config'

/** Drops query strings from recorded URLs: the hub's access_token travels in one. */
export function stripQuery(url: unknown): unknown {
  return typeof url === 'string' ? url.split('?')[0] : url
}

/** Sends unhandled errors to GlitchTip (Sentry protocol); does nothing without a DSN. */
export function initMonitoring(): void {
  if (!config.glitchtipDsn) return
  Sentry.init({
    dsn: config.glitchtipDsn,
    sendDefaultPii: false,
    beforeBreadcrumb: (breadcrumb) =>
      breadcrumb.data ? { ...breadcrumb, data: { ...breadcrumb.data, url: stripQuery(breadcrumb.data.url) } } : breadcrumb,
  })
}

/** For errors the app handles itself (failed commands) that should still reach GlitchTip. */
export function reportError(error: unknown): void {
  Sentry.captureException(error)
}
