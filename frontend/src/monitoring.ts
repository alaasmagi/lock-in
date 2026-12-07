import * as Sentry from '@sentry/vue'
import type { App } from 'vue'
import { config } from './config'

// Headers and query strings carry the bearer token and the hub's access_token, so none of it is sent.
const NO_PERSONAL_DATA = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
}

/** Sends unhandled errors to GlitchTip (Sentry protocol); does nothing without a DSN. */
export function initMonitoring(app: App): void {
  if (!config.glitchtipDsn) return
  Sentry.init({ app, dsn: config.glitchtipDsn, dataCollection: NO_PERSONAL_DATA })
}

/** For errors the UI handles itself (failed commands) that should still reach GlitchTip. */
export function reportError(error: unknown): void {
  Sentry.captureException(error)
}
