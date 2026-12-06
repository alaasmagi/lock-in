import Keycloak from 'keycloak-js'
import { config } from '../config'

export interface UserClaims {
  name: string
  email: string
}

// Single keycloak-js instance; tokens stay in memory and are never written to web storage.
let keycloak: Keycloak | null = null

function instance(): Keycloak {
  if (!keycloak) {
    keycloak = new Keycloak({
      oidcProvider: config.keycloakAuthority,
      clientId: config.keycloakClientId,
    })
  }
  return keycloak
}

export async function initKeycloak(): Promise<boolean> {
  try {
    return await instance().init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
    })
  } catch {
    return false
  }
}

export function getToken(): string | null {
  return instance().token ?? null
}

export function getClaims(): UserClaims {
  const parsed = instance().tokenParsed as { name?: string; email?: string } | undefined
  return { name: parsed?.name ?? '', email: parsed?.email ?? '' }
}

export async function refreshToken(minValidity = 30): Promise<boolean> {
  const kc = instance()
  if (!kc.authenticated) return false
  try {
    await kc.updateToken(minValidity)
    return Boolean(kc.token)
  } catch {
    return false
  }
}

export async function login(redirectUri: string): Promise<void> {
  await instance().login({ redirectUri })
}

export async function logout(redirectUri: string): Promise<void> {
  await instance().logout({ redirectUri })
}
