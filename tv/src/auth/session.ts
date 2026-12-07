import * as SecureStore from 'expo-secure-store'
import { OAuthError, refreshTokens, type TokenSet } from './deviceAuth'

const REFRESH_TOKEN_KEY = 'lockin.refreshToken'
// Refresh this long before the 5 min access token expires.
const MIN_VALIDITY_MS = 30_000

// The access token stays in memory; only the refresh token is persisted, in the Android Keystore.
let accessToken: { value: string; expiresAt: number } | null = null
let refreshToken: string | null = null
let pending: Promise<string | null> | null = null
let signedOutHandler: (() => void) | null = null

export function onSignedOut(handler: () => void): void {
  signedOutHandler = handler
}

/** Loads the stored refresh token; true when this TV has been linked before. */
export async function restoreSession(): Promise<boolean> {
  refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY)
  return refreshToken !== null
}

export async function saveTokens(tokens: TokenSet): Promise<void> {
  accessToken = { value: tokens.accessToken, expiresAt: Date.now() + tokens.expiresInMs }
  refreshToken = tokens.refreshToken
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken)
}

export async function signOut(): Promise<void> {
  accessToken = null
  refreshToken = null
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
  signedOutHandler?.()
}

/**
 * A valid access token, refreshed first when it expires within 30 s or when forced (after a 401).
 * Null when Keycloak rejected the refresh token: the TV is signed out and must be linked again.
 * Any other failure (network, server) is thrown, so being offline never unlinks the TV.
 */
export function validToken(force = false): Promise<string | null> {
  if (!force && accessToken && accessToken.expiresAt - Date.now() > MIN_VALIDITY_MS) {
    return Promise.resolve(accessToken.value)
  }
  if (pending) return pending
  const current = refreshToken
  if (!current) return Promise.resolve(null)
  pending = (async () => {
    try {
      await saveTokens(await refreshTokens(current))
      return accessToken!.value
    } catch (error) {
      if (!(error instanceof OAuthError && error.code === 'invalid_grant')) throw error
      await signOut()
      return null
    } finally {
      pending = null
    }
  })()
  return pending
}
