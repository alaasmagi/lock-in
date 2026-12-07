import { config } from '../config'

export interface DeviceCode {
  deviceCode: string
  userCode: string
  /** Keycloak's device verification page with the code filled in; shown as the QR code. */
  verificationUriComplete: string
  expiresInMs: number
  intervalMs: number
}

export interface TokenSet {
  accessToken: string
  refreshToken: string
  expiresInMs: number
}

interface TokenResponse {
  access_token: string
  refresh_token: string
  expires_in: number
}

/** An OAuth error response from Keycloak's token endpoint (RFC 6749 Section 5.2). */
export class OAuthError extends Error {
  constructor(readonly code: string) {
    super(`Keycloak returned ${code}`)
  }
}

const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code'
// RFC 8628 Section 3.5: slow_down adds 5 s to the polling interval.
const SLOW_DOWN_STEP_MS = 5_000
// offline_access keeps the TV linked after the realm's SSO session ends.
const SCOPE = 'offline_access'

const endpoint = (path: string) => `${config.keycloakAuthority}/protocol/openid-connect/${path}`

async function post<T>(path: string, form: Record<string, string>): Promise<T> {
  const response = await fetch(endpoint(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
  })
  const body = (await response.json()) as T & { error?: string }
  if (!response.ok) throw new OAuthError(body.error ?? `http_${response.status}`)
  return body
}

export function toTokenSet(response: TokenResponse): TokenSet {
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    expiresInMs: response.expires_in * 1000,
  }
}

export async function requestDeviceCode(): Promise<DeviceCode> {
  const response = await post<{
    device_code: string
    user_code: string
    verification_uri_complete: string
    expires_in: number
    interval?: number
  }>('auth/device', { client_id: config.keycloakClientId, scope: SCOPE })

  return {
    deviceCode: response.device_code,
    userCode: response.user_code,
    verificationUriComplete: response.verification_uri_complete,
    expiresInMs: response.expires_in * 1000,
    // RFC 8628 Section 3.2: 5 s when the server does not send one.
    intervalMs: (response.interval ?? 5) * 1000,
  }
}

export async function refreshTokens(refreshToken: string): Promise<TokenSet> {
  return toTokenSet(
    await post<TokenResponse>('token', {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: config.keycloakClientId,
    }),
  )
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}

/**
 * Shows a code through onCode and polls until the user approves it on another device.
 * An expired or denied code is replaced with a new one; a network failure keeps polling.
 */
export async function linkDevice(onCode: (code: DeviceCode) => void, signal: AbortSignal): Promise<TokenSet> {
  for (;;) {
    const code = await requestDeviceCode()
    onCode(code)
    let interval = code.intervalMs

    for (;;) {
      await wait(interval, signal)
      try {
        return toTokenSet(
          await post<TokenResponse>('token', {
            grant_type: DEVICE_GRANT,
            device_code: code.deviceCode,
            client_id: config.keycloakClientId,
          }),
        )
      } catch (error) {
        if (!(error instanceof OAuthError) || error.code === 'authorization_pending') continue
        if (error.code === 'slow_down') {
          interval += SLOW_DOWN_STEP_MS
          continue
        }
        if (error.code === 'expired_token' || error.code === 'access_denied') break
        throw error
      }
    }
  }
}
