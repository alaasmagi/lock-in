import { HubConnectionBuilder, LogLevel, type HubConnection, type RetryContext } from '@microsoft/signalr'
import { config } from '../config'

export const BOARD_HUB_PATH = '/hubs/board'

const RETRY_DELAYS_MS = [0, 2_000, 5_000, 10_000]

/** Never gives up: after the last step it keeps retrying every 10 s, so state syncs soon after an outage ends (spec Section 10). */
export function nextRetryDelay(context: Pick<RetryContext, 'previousRetryCount'>): number {
  return RETRY_DELAYS_MS[Math.min(context.previousRetryCount, RETRY_DELAYS_MS.length - 1)]!
}

export function createBoardConnection(accessToken: () => Promise<string>): HubConnection {
  return new HubConnectionBuilder()
    // The token travels as the access_token query parameter on the WebSocket; no cookies are sent.
    .withUrl(`${config.apiBaseUrl}${BOARD_HUB_PATH}`, { accessTokenFactory: accessToken, withCredentials: false })
    .withAutomaticReconnect({ nextRetryDelayInMilliseconds: nextRetryDelay })
    .configureLogging(LogLevel.Warning)
    .build()
}
